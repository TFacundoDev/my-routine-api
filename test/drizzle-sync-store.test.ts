import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, describe, expect, inject, it } from "vitest";
import { SYNCABLE_TYPES } from "../src/app.module";
import { DrizzleSyncStore } from "../src/modules/sync/infrastructure/drizzle-sync-store";
import { newUser } from "./helpers";

const pool = new Pool({ connectionString: inject("databaseUrl") });
const store = new DrizzleSyncStore(drizzle(pool), SYNCABLE_TYPES);
afterAll(() => pool.end());

const row = (id: string, naturalKey: string | null = null, deletedAt: Date | null = null) => ({
  id,
  data: { id, kg: 70 },
  updatedAt: new Date("2026-11-30T10:00:00Z"),
  deletedAt,
  naturalKey,
});

describe("almacenamiento de la sincronización (PostgreSQL)", () => {
  it("las versiones crecen y cada usuario ve solo lo suyo", async () => {
    const [ana, beto] = [newUser(), newUser()];
    const id = crypto.randomUUID();
    const v1 = await store.transaction(ana, (tx) => tx.save("bodyWeights", row(id)));
    const v2 = await store.transaction(ana, (tx) => tx.save("bodyWeights", row(id)));
    expect(v2).toBeGreaterThan(v1);

    expect(await store.transaction(beto, (tx) => tx.find("bodyWeights", id))).toBeNull();
    expect(await store.changesSince(beto, 0, 10)).toEqual([]);
    // El mismo id en otro usuario es otro registro: nunca se cruzan.
    await store.transaction(beto, (tx) => tx.save("bodyWeights", row(id)));
    expect(await store.changesSince(ana, 0, 10)).toHaveLength(1);
  });

  it("entrega los cambios de todas las tablas en orden de versión y respeta el límite", async () => {
    const user = newUser();
    await store.transaction(user, async (tx) => {
      await tx.save("words", row(crypto.randomUUID()));
      await tx.save("bodyWeights", row(crypto.randomUUID()));
      await tx.save("topics", row(crypto.randomUUID()));
    });
    const all = await store.changesSince(user, 0, 10);
    expect(all.map((r) => r.type)).toEqual(["words", "bodyWeights", "topics"]);
    const page = await store.changesSince(user, all[0]!.serverVersion, 1);
    expect(page.map((r) => r.type)).toEqual(["bodyWeights"]);
  });

  it("la base impide dos registros vivos con la misma clave natural, pero permite uno borrado", async () => {
    const user = newUser();
    await store.transaction(user, (tx) => tx.save("bodyWeights", row(crypto.randomUUID(), "2026-11-23")));
    await store.transaction(user, (tx) => tx.save("bodyWeights", row(crypto.randomUUID(), "2026-11-23", new Date())));
    await expect(store.transaction(user, (tx) => tx.save("bodyWeights", row(crypto.randomUUID(), "2026-11-23")))).rejects.toThrow();
    expect(await store.transaction(user, (tx) => tx.findLiveByNaturalKey("bodyWeights", "2026-11-23"))).not.toBeNull();
  });
});
