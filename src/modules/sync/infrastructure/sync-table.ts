import { sql } from "drizzle-orm";
import { bigint, index, jsonb, pgSequence, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/** Versión de servidor: un número creciente compartido por todas las tablas sincronizables. */
export const syncVersion = pgSequence("sync_version", { startWith: 1 });

/**
 * Tabla de un tipo de registro sincronizable. Todas comparten la misma forma (ADR 0003):
 * el registro validado en `data` y las columnas que hacen falta para sincronizar y filtrar.
 */
export function syncTable(name: string) {
  return pgTable(
    name,
    {
      userId: uuid("user_id").notNull(),
      id: uuid("id").notNull(),
      data: jsonb("data").$type<Record<string, unknown>>().notNull(),
      naturalKey: text("natural_key"),
      updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull(),
      deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
      serverVersion: bigint("server_version", { mode: "number" }).notNull(),
      createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    },
    (t) => [
      // Los ids los genera el dispositivo; la clave incluye al usuario para que nunca se crucen datos.
      primaryKey({ name: `${name}_pkey`, columns: [t.userId, t.id] }),
      index(`${name}_user_version_idx`).on(t.userId, t.serverVersion),
      uniqueIndex(`${name}_user_natural_key_idx`)
        .on(t.userId, t.naturalKey)
        .where(sql`${t.deletedAt} is null and ${t.naturalKey} is not null`),
    ],
  );
}

export type SyncTable = ReturnType<typeof syncTable>;
