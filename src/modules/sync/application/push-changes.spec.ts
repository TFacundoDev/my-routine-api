import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { Clock } from "@/shared/application/clock";
import { baseRecordSchema } from "@/shared/domain/record";
import { InMemorySyncStore } from "./in-memory-sync-store";
import { PullChanges } from "./pull-changes";
import { PushChanges } from "./push-changes";
import { SyncableRegistry } from "./syncable-registry";

class FixedClock extends Clock {
  now = () => new Date("2026-11-30T12:00:00.000Z");
}

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";
const dayLog = (id: string, updatedAt: string, extra: Record<string, unknown> = {}) => ({
  id,
  createdAt: "2026-11-30T08:00:00.000Z",
  updatedAt,
  deletedAt: null,
  date: "2026-11-30",
  ...extra,
});
const ID_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ID_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("recibir cambios", () => {
  let store: InMemorySyncStore;
  let push: PushChanges;
  let pull: PullChanges;

  beforeEach(() => {
    store = new InMemorySyncStore();
    const registry = new SyncableRegistry([
      {
        type: "dayLogs",
        schema: baseRecordSchema.extend({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).loose(),
        naturalKey: (r) => String(r.date),
        table: null,
      },
    ]);
    push = new PushChanges(registry, store, new FixedClock());
    pull = new PullChanges(store);
  });

  it("guarda lo válido y rechaza solo lo inválido, con el motivo", async () => {
    const results = await push.execute(USER, [
      { type: "dayLogs", record: dayLog(ID_A, "2026-11-30T09:00:00.000Z") },
      { type: "dayLogs", record: { id: ID_B, date: "ayer" } },
      { type: "comidas", record: dayLog(ID_A, "2026-11-30T09:00:00.000Z") },
    ]);
    expect(results.map((r) => r.status)).toEqual(["applied", "rejected", "rejected"]);
    expect(results[1]?.errors?.some((e) => e.startsWith("date"))).toBe(true);
    expect(results[2]?.errors).toEqual(["Tipo desconocido: comidas"]);
  });

  it("reenviar lo mismo no cambia nada y una versión vieja no pisa a la nueva", async () => {
    await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T10:00:00.000Z", { note: "nueva" }) }]);
    const again = await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T10:00:00.000Z", { note: "nueva" }) }]);
    const old = await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T09:00:00.000Z", { note: "vieja" }) }]);
    expect(again[0]?.status).toBe("unchanged");
    expect(old[0]?.status).toBe("stale");
    const { changes } = await pull.execute(USER, 0, 10);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.record.note).toBe("nueva");
  });

  it("dos registros del mismo día: queda el más reciente y el otro se borra para todos", async () => {
    await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T09:00:00.000Z") }]);
    const newer = await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_B, "2026-11-30T10:00:00.000Z") }]);
    expect(newer[0]?.status).toBe("applied");

    const older = await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T09:30:00.000Z") }]);
    // El A ya estaba borrado por el B (con fecha actual), así que este envío viejo llega tarde.
    expect(older[0]?.status).toBe("stale");

    const { changes } = await pull.execute(USER, 0, 10);
    const byId = Object.fromEntries(changes.map((c) => [c.record.id, c.record]));
    expect(byId[ID_A]?.deletedAt).toBe("2026-11-30T12:00:00.000Z");
    expect(byId[ID_B]?.deletedAt).toBeNull();
  });

  it("si llega uno más viejo para un día que ya existe, el que llega queda borrado", async () => {
    await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_A, "2026-11-30T10:00:00.000Z") }]);
    const results = await push.execute(USER, [{ type: "dayLogs", record: dayLog(ID_B, "2026-11-30T09:00:00.000Z") }]);
    expect(results[0]?.status).toBe("superseded");
  });

  it("cada usuario ve solo lo suyo y la paginación avisa si quedan cambios", async () => {
    await push.execute(USER, [
      { type: "dayLogs", record: dayLog(ID_A, "2026-11-30T09:00:00.000Z") },
      { type: "dayLogs", record: dayLog(ID_B, "2026-11-30T09:00:00.000Z", { date: "2026-12-01" }) },
    ]);
    expect((await pull.execute(OTHER, 0, 10)).changes).toEqual([]);

    const first = await pull.execute(USER, 0, 1);
    expect(first).toMatchObject({ hasMore: true });
    const second = await pull.execute(USER, first.cursor, 1);
    expect(second).toMatchObject({ hasMore: false });
    expect(second.changes[0]?.record.id).not.toBe(first.changes[0]?.record.id);
  });
});
