import { randomUUID } from "node:crypto";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { Client, type Pool } from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, inject, it, vi } from "vitest";
import { configureApp } from "../src/app.factory";
import { AppModule } from "../src/app.module";
import { Voice } from "../src/modules/dictionary/application/voice";
import { DAILY_LIMITS } from "../src/modules/dictionary/domain/ai-quota";
import { WordExpert } from "../src/modules/dictionary/application/word-expert";
import { fail, ok } from "../src/shared/domain/result";
import { PG_POOL } from "../src/shared/database/database.module";
import { newUser, record, sessionFor, TEST_SECRET } from "./helpers";

let app: NestExpressApplication;
const owner = newUser();

/** Una cuenta ya registrada, con el rango pedido. */
async function accountWith(rank?: "plus" | "admin"): Promise<string> {
  const id = newUser();
  const pool = app.get<Pool>(PG_POOL);
  await pool.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@x.com`]);
  if (rank) await pool.query("insert into user_ranks (user_id, rank) values ($1, $2)", [id, rank]);
  return id;
}
const auth = async (userId: string) => `Bearer ${await sessionFor(userId)}`;

const rama = { translation: "rama", partOfSpeech: "noun", context: "en Git, una línea de trabajo separada" };
const example = { text: "I pushed the branch.", translation: "Subí la rama." };
/** En lugar de Gemini: las pruebas no salen a internet ni gastan cupo. */
const expert = {
  meanings: vi.fn((word: string) => Promise.resolve(word === "caido" ? fail("unavailable") : ok([rama]))),
  sentences: vi.fn(() => Promise.resolve(ok([example]))),
};

const wav = Buffer.from("RIFF1234WAVE");
const voice = { say: vi.fn((text: string) => Promise.resolve(text === "caido" ? fail("unavailable") : ok(wav))) };

beforeAll(async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: inject("databaseUrl"),
    SUPABASE_URL: "https://demo.supabase.co",
    SUPABASE_JWT_SECRET: TEST_SECRET,
    CORS_ORIGINS: "http://localhost:3000",
    LOG_LEVEL: "silent",
    OWNER_USERS: owner,
  });
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(WordExpert)
    .useValue(expert)
    .overrideProvider(Voice)
    .useValue(voice)
    .compile();
  app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.init();
});
afterAll(() => app?.close());

const http = () => request(app.getHttpServer());

describe("API (pedidos HTTP completos)", () => {
  it("el endpoint de salud es público y comprueba la base", async () => {
    await http().get("/health").expect(200, { status: "ok" });
  });

  it("sin sesión o con una sesión inválida responde 401 con formato de error estándar", async () => {
    const missing = await http().get("/sync/pull").expect(401);
    expect(missing.headers["content-type"]).toContain("application/problem+json");
    expect(missing.body).toMatchObject({ status: 401, detail: "Falta la sesión." });
    await http().get("/sync/pull").set("authorization", "Bearer inventada").expect(401);
  });

  it("lo que un dispositivo envía, otro lo recibe; y otro usuario no lo ve", async () => {
    const [ana, beto] = [newUser(), newUser()];
    const weight = record({ weekStart: "2026-11-23", kg: 71 });
    const push = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${await sessionFor(ana)}`)
      .send({ changes: [{ type: "bodyWeights", record: weight }] })
      .expect(200);
    expect(push.body.results).toEqual([{ type: "bodyWeights", id: weight.id, status: "applied" }]);

    const pulled = await http()
      .get("/sync/pull?since=0")
      .set("authorization", `Bearer ${await sessionFor(ana)}`)
      .expect(200);
    expect(pulled.body.changes).toHaveLength(1);
    expect(pulled.body.changes[0].record).toEqual(weight);
    expect(pulled.body.hasMore).toBe(false);

    const other = await http()
      .get("/sync/pull?since=0")
      .set("authorization", `Bearer ${await sessionFor(beto)}`)
      .expect(200);
    expect(other.body.changes).toEqual([]);
  });

  it("reintentar el mismo envío es seguro y lo inválido se rechaza sin frenar el resto", async () => {
    const token = await sessionFor(newUser());
    const word = record({ word: "bottleneck", translation: "", sentence: "", learned: false });
    const body = {
      changes: [
        { type: "words", record: word },
        { type: "words", record: { ...record({}), word: "" } },
      ],
    };
    const first = await http().post("/sync/push").set("authorization", `Bearer ${token}`).send(body).expect(200);
    const again = await http().post("/sync/push").set("authorization", `Bearer ${token}`).send(body).expect(200);
    expect(first.body.results.map((r: { status: string }) => r.status)).toEqual(["applied", "rejected"]);
    expect(again.body.results.map((r: { status: string }) => r.status)).toEqual(["unchanged", "rejected"]);
  });

  it("dos dispositivos crean el mismo día sin conexión: queda uno solo, con lo de los dos", async () => {
    const token = await sessionFor(newUser());
    const day = (updatedAt: string, extra: Record<string, unknown>) =>
      record(
        {
          date: "2026-11-30",
          doneBlockIds: [],
          extraBlocks: [],
          summary: null,
          ...extra,
          // La app marca todos los campos: los que tocó con la hora del cambio, el resto con la de creación.
          fieldsUpdatedAt: {
            doneBlockIds: "2026-11-30T08:00:00.000Z",
            extraBlocks: "2026-11-30T08:00:00.000Z",
            ...Object.fromEntries(Object.keys(extra).map((k) => [k, updatedAt])),
          },
        },
        updatedAt,
      );
    const phone = day("2026-11-30T09:00:00.000Z", { doneBlockIds: ["b1"] });
    const laptop = day("2026-11-30T11:00:00.000Z", { extraBlocks: [{ id: "x1", time: "14:00", title: "Programar" }] });
    for (const r of [phone, laptop])
      await http()
        .post("/sync/push")
        .set("authorization", `Bearer ${token}`)
        .send({ changes: [{ type: "dayLogs", record: r }] })
        .expect(200);

    const pulled = await http().get("/sync/pull").set("authorization", `Bearer ${token}`).expect(200);
    const byId = Object.fromEntries(pulled.body.changes.map((c: { record: { id: string } }) => [c.record.id, c.record]));
    expect(byId[laptop.id].deletedAt).not.toBeNull();
    expect(byId[phone.id].deletedAt).toBeNull();
    expect(byId[phone.id].doneBlockIds).toEqual(["b1"]);
    expect(byId[phone.id].extraBlocks).toEqual([{ id: "x1", time: "14:00", title: "Programar" }]);
  });

  it("un bloque agregado en la compu no se borra si el celular, con la versión vieja, marca algo después", async () => {
    const token = await sessionFor(newUser());
    const t0 = "2026-12-21T08:00:00.000Z";
    const stamps = { doneBlockIds: t0, skippedBlockIds: t0, runKm: t0, extraBlocks: t0, summary: t0 };
    const created = record(
      { date: "2026-12-21", doneBlockIds: [], skippedBlockIds: [], runKm: null, extraBlocks: [], summary: null, fieldsUpdatedAt: stamps },
      t0,
    );
    const send = (r: Record<string, unknown>) =>
      http()
        .post("/sync/push")
        .set("authorization", `Bearer ${token}`)
        .send({ changes: [{ type: "dayLogs", record: r }] })
        .expect(200);
    await send(created);
    const extra = [{ id: "x1", time: "14:00", end: "15:30", title: "Programming", replaces: "gym", kind: "study" }];
    await send({
      ...created,
      extraBlocks: extra,
      updatedAt: "2026-12-21T17:00:00.000Z",
      fieldsUpdatedAt: { ...stamps, extraBlocks: "2026-12-21T17:00:00.000Z" },
    });
    await send({
      ...created,
      doneBlockIds: ["b1"],
      updatedAt: "2026-12-21T18:00:00.000Z",
      fieldsUpdatedAt: { ...stamps, doneBlockIds: "2026-12-21T18:00:00.000Z" },
    });

    const pulled = await http().get("/sync/pull").set("authorization", `Bearer ${token}`).expect(200);
    const saved = pulled.body.changes.find((c: { record: { id: string } }) => c.record.id === created.id).record;
    expect(saved.extraBlocks).toEqual(extra);
    expect(saved.doneBlockIds).toEqual(["b1"]);
  });

  it("acepta proyectos, lo hecho en aprendizaje y actividades de inglés; la misma actividad en dos dispositivos queda una", async () => {
    const token = await sessionFor(newUser());
    const project = record({ name: "Juntada", position: 0 });
    const log = record({ date: "2026-12-16", target: "project", refId: project.id });
    const activity = (updatedAt: string) =>
      record({ key: "series", category: "listening", title: "Serie", minutes: 25, how: "", why: "", position: 0 }, updatedAt);
    const [phone, laptop] = [activity("2026-12-16T09:00:00.000Z"), activity("2026-12-16T11:00:00.000Z")];
    const push = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${token}`)
      .send({
        changes: [
          { type: "projects", record: project },
          { type: "studyLogs", record: log },
          { type: "englishActivities", record: phone },
          { type: "englishActivities", record: laptop },
        ],
      })
      .expect(200);
    expect(push.body.results.map((r: { status: string }) => r.status)).toEqual(["applied", "applied", "applied", "applied"]);

    const pulled = await http().get("/sync/pull").set("authorization", `Bearer ${token}`).expect(200);
    const live = pulled.body.changes
      .filter((c: { record: { deletedAt: string | null } }) => c.record.deletedAt === null)
      .map((c: { type: string }) => c.type);
    expect(live.sort()).toEqual(["englishActivities", "projects", "studyLogs"]);
  });

  it("el mismo concepto se puede anotar en dos bloques de aprendizaje del mismo día", async () => {
    const token = await sessionFor(newUser());
    const refId = crypto.randomUUID();
    const morning = record({ date: "2026-12-21", target: "item", refId, blockId: "manana" });
    const afternoon = record({ date: "2026-12-21", target: "item", refId, blockId: "tarde" });
    const push = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${token}`)
      .send({
        changes: [
          { type: "studyLogs", record: morning },
          { type: "studyLogs", record: afternoon },
        ],
      })
      .expect(200);
    expect(push.body.results.map((r: { status: string }) => r.status)).toEqual(["applied", "applied"]);

    const pulled = await http().get("/sync/pull").set("authorization", `Bearer ${token}`).expect(200);
    const live = pulled.body.changes.filter((c: { record: { deletedAt: string | null } }) => c.record.deletedAt === null);
    expect(live.map((c: { record: { blockId: string } }) => c.record.blockId).sort()).toEqual(["manana", "tarde"]);
  });

  it("varias ideas del mismo proyecto hechas el mismo día se guardan todas", async () => {
    const user = await sessionFor(newUser());
    const auth = { authorization: `Bearer ${user}` };
    const at = "2026-12-26T12:58:00.000Z";
    const idea = (taskId: string) => ({
      type: "studyLogs",
      record: {
        id: randomUUID(),
        date: "2026-12-26",
        target: "project",
        refId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        blockId: "tarde",
        taskId,
        createdAt: at,
        updatedAt: at,
        deletedAt: null,
      },
    });
    const res = await http()
      .post("/sync/push")
      .set(auth)
      .send({ changes: [idea("a"), idea("b"), idea("c")] });
    expect((res.body as { results: Array<{ status: string }> }).results.map((r) => r.status)).toEqual(["applied", "applied", "applied"]);
  });

  it("acepta categorías de temas, temas con categoría y notas del día", async () => {
    const token = await sessionFor(newUser());
    const category = record({ name: "Backend", position: 0 });
    const topic = record({ name: "Docker", notes: "", position: 0, categoryId: category.id });
    const loose = record({ name: "SQL", notes: "", position: 1, categoryId: null });
    const note = record({ date: "2026-12-21", text: "Aprendí a usar volúmenes" });
    const push = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${token}`)
      .send({
        changes: [
          { type: "topicCategories", record: category },
          { type: "topics", record: topic },
          { type: "topics", record: loose },
          { type: "learningNotes", record: note },
        ],
      })
      .expect(200);
    expect(push.body.results.map((r: { status: string }) => r.status)).toEqual(["applied", "applied", "applied", "applied"]);

    const pulled = await http().get("/sync/pull").set("authorization", `Bearer ${token}`).expect(200);
    const types = pulled.body.changes.map((c: { type: string }) => c.type);
    expect(types.sort()).toEqual(["learningNotes", "topicCategories", "topics", "topics"]);
  });

  it("dos dispositivos agregan una comida propia cada uno sin conexión: se conservan las dos, y borrar una no toca la otra", async () => {
    const token = await sessionFor(newUser());
    const push = (changes: unknown[]) => http().post("/sync/push").set("authorization", `Bearer ${token}`).send({ changes }).expect(200);
    const chipa = record({ meal: "breakfast", name: "Chipá con mate cocido", protein: 12 });
    const guiso = record({ meal: "lunch", name: "Guiso de arroz", protein: null });
    await push([{ type: "ownMeals", record: chipa }]);
    await push([{ type: "ownMeals", record: guiso }]);
    const later = new Date(Date.parse(chipa.updatedAt) + 60_000).toISOString();
    await push([{ type: "ownMeals", record: { ...chipa, updatedAt: later, deletedAt: later } }]);

    const pulled = await http().get("/sync/pull?since=0").set("authorization", `Bearer ${token}`).expect(200);
    const live = pulled.body.changes.filter((c: { record: { deletedAt: string | null } }) => c.record.deletedAt === null);
    expect(live.map((c: { record: { name: string } }) => c.record.name)).toEqual(["Guiso de arroz"]);
    expect(pulled.body.changes).toHaveLength(2);
  });

  it("acepta actividades de inglés de escritura", async () => {
    const token = await sessionFor(newUser());
    const activity = record({ key: "write-day", category: "writing", title: "Contá tu día", minutes: 15, how: "", why: "", position: 0 });
    const res = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${token}`)
      .send({ changes: [{ type: "englishActivities", record: activity }] })
      .expect(200);
    expect(res.body.results[0].status).toBe("applied");
  });

  it("acepta un lote completo de 500 cambios, aunque pese más de 100 KB", async () => {
    const token = await sessionFor(newUser());
    const words = Array.from({ length: 500 }, (_, i) =>
      record({ word: `word-${i}`, translation: "una traducción larga", sentence: "A sentence with the word. ".repeat(4), learned: false }),
    );
    const body = { changes: words.map((w) => ({ type: "words", record: w })) };
    expect(JSON.stringify(body).length).toBeGreaterThan(100 * 1024);
    const res = await http().post("/sync/push").set("authorization", `Bearer ${token}`).send(body).expect(200);
    expect(res.body.results.every((r: { status: string }) => r.status === "applied")).toBe(true);
  });

  it("un cuerpo mal formado responde 400 con el detalle de cada campo", async () => {
    const response = await http()
      .post("/sync/push")
      .set("authorization", `Bearer ${await sessionFor(newUser())}`)
      .send({ cambios: [] })
      .expect(400);
    expect(response.body.errors[0]).toMatchObject({ path: "changes" });
  });

  it("el límite de pedidos es por usuario: que uno se pase no frena a los demás", async () => {
    const [ana, beto] = [await sessionFor(newUser()), await sessionFor(newUser())];
    const pull = (token: string) => http().get("/sync/pull").set("authorization", `Bearer ${token}`);
    let last = 0;
    for (let i = 0; i < 125; i++) last = (await pull(ana)).status;
    expect(last).toBe(429);
    await pull(beto).expect(200);
    await http().get("/health").expect(200);
  });

  it("los pedidos sin sesión válida también tienen límite", async () => {
    let last = 0;
    for (let i = 0; i < 125; i++) last = (await http().get("/sync/pull").set("authorization", "Bearer inventada")).status;
    expect(last).toBe(429);
  });

  it("si la base corta una conexión en reposo, la API sigue andando", async () => {
    const pool = app.get<Pool>(PG_POOL);
    const client = await pool.connect();
    const { rows } = await client.query<{ pid: number }>("select pg_backend_pid() as pid");
    client.release();
    const admin = new Client({ connectionString: inject("databaseUrl") });
    await admin.connect();
    await admin.query("select pg_terminate_backend($1)", [rows[0]!.pid]);
    await admin.end();
    await new Promise((resolve) => setTimeout(resolve, 200));
    await http().get("/health").expect(200, { status: "ok" });
  });

  it("el diccionario consulta una sola vez por palabra, aunque la escriban distinto personas distintas", async () => {
    const ask = async (path: string) =>
      http()
        .get(path)
        .set("authorization", await auth(await accountWith("plus")));
    expect((await ask("/dictionary/meanings?word=Branch")).body).toEqual({ meanings: [rama] });
    expect((await ask("/dictionary/meanings?word=%20%20BRANCH%20")).body).toEqual({ meanings: [rama] });
    expect(expert.meanings).toHaveBeenCalledTimes(1);
    expect(expert.meanings).toHaveBeenCalledWith("branch");

    expect((await ask("/dictionary/sentences?word=branch&meaning=rama")).body).toEqual({ sentences: [example] });
    expect((await ask("/dictionary/sentences?word=Branch&meaning=rama")).body).toEqual({ sentences: [example] });
    expect(expert.sentences).toHaveBeenCalledTimes(1);
  });

  it("el diccionario pide sesión, rechaza textos largos y avisa si no está disponible", async () => {
    await http().get("/dictionary/meanings?word=branch").expect(401);
    const session = await auth(await accountWith("plus"));
    await http()
      .get(`/dictionary/meanings?word=${"x".repeat(201)}`)
      .set("authorization", session)
      .expect(400);
    const down = await http().get("/dictionary/meanings?word=caido").set("authorization", session).expect(503);
    expect(down.body).toMatchObject({ title: "No disponible", status: 503 });
  });

  it("la voz de IA lee una palabra, la guarda para todos y corta al llegar al límite del día", async () => {
    await http().get("/dictionary/speech?text=branch").expect(401);
    const session = await auth(await accountWith("plus"));
    const listen = (text: string, as = session) =>
      http().get("/dictionary/speech").query({ text }).set("authorization", as).responseType("blob");

    const first = await listen("Branch").expect(200).expect("content-type", "audio/wav");
    expect(first.body).toEqual(wav);
    expect(first.headers["cache-control"]).toContain("private");
    await listen("branch").expect(200);
    expect(voice.say).toHaveBeenCalledTimes(1);

    await listen("caido").expect(503);
    for (let i = 1; i < DAILY_LIMITS.audio; i++) await listen(`word${"a".repeat(i)}`).expect(200);
    const limit = await http().get("/dictionary/speech?text=merge").set("authorization", session).expect(429);
    expect(limit.body).toMatchObject({ type: "daily-limit", status: 429 });
    await listen("branch").expect(200);
    await listen("merge", await auth(await accountWith("plus"))).expect(200);
  });

  it("una cuenta plus traduce hasta el límite del día, y lo ya guardado no cuenta", async () => {
    const session = await auth(await accountWith("plus"));
    const ask = (path: string) => http().get(`/dictionary/${path}`).set("authorization", session);
    for (let i = 0; i < DAILY_LIMITS.word; i++) await ask(`meanings?word=nueva${"a".repeat(i)}`).expect(200);
    expect((await ask("meanings?word=otra").expect(429)).body).toMatchObject({ type: "daily-limit" });
    await ask("meanings?word=nueva").expect(200);
    await ask("sentences?word=otra&meaning=mi%20significado").expect(200);
  });

  it("una cuenta nueva es básica: usa la app, pero nada de lo que gasta IA", async () => {
    const session = await auth(await accountWith());
    expect((await http().get("/me").set("authorization", session).expect(200)).body).toEqual({ rank: "basic" });
    await http().get("/sync/pull").set("authorization", session).expect(200);
    for (const path of ["meanings?word=branch", "sentences?word=branch&meaning=rama", "speech?text=branch"]) {
      const denied = await http().get(`/dictionary/${path}`).set("authorization", session).expect(403);
      expect(denied.body).toMatchObject({ status: 403, detail: "Tu rango no permite usar esto." });
    }
  });

  it("el panel es solo de admin: ve las cuentas y cambia rangos, que valen al instante", async () => {
    const [ana, plus] = [await accountWith(), await accountWith("plus")];
    const [asOwner, asAna] = [await auth(owner), await auth(ana)];
    await app
      .get<Pool>(PG_POOL)
      .query("insert into auth.users (id, email, created_at) values ($1, 'facu@x.com', '2020-01-01') on conflict do nothing", [owner]);
    await app.get<Pool>(PG_POOL).query("insert into auth.sessions values ($1, '2026-12-01T10:00:00Z', '2026-12-02 10:00:00')", [ana]);
    const change = (as: string, id: string, rank: string) =>
      http().put(`/admin/accounts/${id}/rank`).set("authorization", as).send({ rank });

    for (const path of ["/admin/accounts", "/admin/ai-usage"]) {
      await http().get(path).expect(401);
      await http().get(path).set("authorization", asAna).expect(403);
      await http()
        .get(path)
        .set("authorization", await auth(plus))
        .expect(403);
    }
    await change(asAna, ana, "admin").expect(403);

    await change(asOwner, ana, "plus").expect(200, { rank: "plus" });
    await http().get("/dictionary/meanings?word=branch").set("authorization", asAna).expect(200);
    await change(asOwner, owner, "basic").expect(409);
    await change(asOwner, newUser(), "plus").expect(404);
    await change(asOwner, ana, "rey").expect(400);

    const { accounts } = (await http().get("/admin/accounts").set("authorization", asOwner).expect(200)).body as {
      accounts: Array<{ id: string }>;
    };
    const find = (id: string) => accounts.find((a) => a.id === id);
    expect(find(ana)).toMatchObject({ email: `${ana}@x.com`, rank: "plus", owner: false, lastSeenAt: "2026-12-02T10:00:00.000Z" });
    expect(find(owner)).toMatchObject({ rank: "admin", owner: true });
    expect(accounts.at(-1)?.id).toBe(owner);
  });

  it("el admin no tiene límite de audios, y el panel cuenta los de todos", async () => {
    const session = await auth(owner);
    const usage = async () =>
      (await http().get("/admin/ai-usage").set("authorization", session).expect(200)).body as Record<
        "audiosToday" | "audiosPerDay" | "savedAudios",
        number
      >;
    const before = await usage();
    for (let i = 0; i <= DAILY_LIMITS.audio; i++) {
      await http()
        .get("/dictionary/speech")
        .query({ text: `admin${"a".repeat(i)}` })
        .set("authorization", session)
        .expect(200);
    }
    const after = await usage();
    expect(after.audiosPerDay).toBe(10);
    expect(after.audiosToday - before.audiosToday).toBe(DAILY_LIMITS.audio + 1);
    expect(after.savedAudios - before.savedAudios).toBe(DAILY_LIMITS.audio + 1);
  });
});
