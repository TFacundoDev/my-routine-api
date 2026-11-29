import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { RecordToSave, StoredRecord, SyncStore, SyncTransaction } from "../application/sync-store";
import type { SyncableType } from "../domain/syncable-type";
import { type SyncTable, syncVersion } from "./sync-table";

type Executor = Pick<NodePgDatabase, "select" | "insert" | "execute">;

function toStored(type: string, row: SyncTable["$inferSelect"]): StoredRecord {
  return { type, id: row.id, data: row.data, updatedAt: row.updatedAt, deletedAt: row.deletedAt, serverVersion: row.serverVersion };
}

class DrizzleSyncTransaction implements SyncTransaction {
  constructor(
    private readonly db: Executor,
    private readonly userId: string,
    private readonly tables: Map<string, SyncTable>,
  ) {}

  private table(type: string): SyncTable {
    const table = this.tables.get(type);
    if (!table) throw new Error(`Tabla desconocida para el tipo ${type}`);
    return table;
  }

  async find(type: string, id: string): Promise<StoredRecord | null> {
    const t = this.table(type);
    const [row] = await this.db
      .select()
      .from(t)
      .where(and(eq(t.userId, this.userId), eq(t.id, id)))
      .limit(1);
    return row ? toStored(type, row) : null;
  }

  async findLiveByNaturalKey(type: string, naturalKey: string): Promise<StoredRecord | null> {
    const t = this.table(type);
    const [row] = await this.db
      .select()
      .from(t)
      .where(and(eq(t.userId, this.userId), eq(t.naturalKey, naturalKey), isNull(t.deletedAt)))
      .limit(1);
    return row ? toStored(type, row) : null;
  }

  async save(type: string, record: RecordToSave): Promise<number> {
    const t = this.table(type);
    const values = {
      data: record.data,
      naturalKey: record.naturalKey,
      updatedAt: record.updatedAt,
      deletedAt: record.deletedAt,
      serverVersion: sql<number>`nextval('${sql.raw(syncVersion.seqName ?? "sync_version")}')`,
    };
    const [saved] = await this.db
      .insert(t)
      .values({ userId: this.userId, id: record.id, ...values })
      .onConflictDoUpdate({ target: [t.userId, t.id], set: values })
      .returning({ serverVersion: t.serverVersion });
    return saved!.serverVersion;
  }
}

/** Adaptador de la sincronización sobre PostgreSQL con Drizzle. */
export class DrizzleSyncStore implements SyncStore {
  private readonly tables: Map<string, SyncTable>;

  constructor(
    private readonly db: NodePgDatabase,
    types: SyncableType[],
  ) {
    this.tables = new Map(types.map((t) => [t.type, t.table as SyncTable]));
  }

  transaction<T>(userId: string, work: (tx: SyncTransaction) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      // Un envío a la vez por usuario: las versiones quedan en orden de confirmación.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`);
      return work(new DrizzleSyncTransaction(tx, userId, this.tables));
    });
  }

  async changesSince(userId: string, since: number, limit: number): Promise<StoredRecord[]> {
    // Los `limit` más chicos de cada tabla incluyen a los `limit` más chicos del total.
    const perTable = await Promise.all(
      [...this.tables].map(async ([type, t]) => {
        const rows = await this.db
          .select()
          .from(t)
          .where(and(eq(t.userId, userId), gt(t.serverVersion, since)))
          .orderBy(asc(t.serverVersion))
          .limit(limit);
        return rows.map((row) => toStored(type, row));
      }),
    );
    return perTable
      .flat()
      .sort((a, b) => a.serverVersion - b.serverVersion)
      .slice(0, limit);
  }
}
