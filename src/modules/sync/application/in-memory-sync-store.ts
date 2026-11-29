import type { RecordToSave, StoredRecord, SyncStore, SyncTransaction } from "./sync-store";

/**
 * Implementación en memoria del puerto, para probar los casos de uso sin base de datos.
 * Respeta las mismas garantías que el adaptador real (aislamiento por usuario y versiones crecientes).
 */
export class InMemorySyncStore implements SyncStore {
  private version = 0;
  readonly rows = new Map<string, StoredRecord & { userId: string; naturalKey: string | null }>();

  transaction<T>(userId: string, work: (tx: SyncTransaction) => Promise<T>): Promise<T> {
    const key = (type: string, id: string) => `${userId}|${type}|${id}`;
    const tx: SyncTransaction = {
      find: (type, id) => Promise.resolve(this.rows.get(key(type, id)) ?? null),
      findLiveByNaturalKey: (type, naturalKey) =>
        Promise.resolve(
          [...this.rows.values()].find(
            (r) => r.userId === userId && r.type === type && r.naturalKey === naturalKey && r.deletedAt === null,
          ) ?? null,
        ),
      save: (type, record: RecordToSave) => {
        this.version += 1;
        this.rows.set(key(type, record.id), { ...record, type, userId, serverVersion: this.version });
        return Promise.resolve(this.version);
      },
    };
    return work(tx);
  }

  changesSince(userId: string, since: number, limit: number): Promise<StoredRecord[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((r) => r.userId === userId && r.serverVersion > since)
        .sort((a, b) => a.serverVersion - b.serverVersion)
        .slice(0, limit),
    );
  }
}
