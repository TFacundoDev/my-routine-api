import type { SyncStore } from "./sync-store";

export interface PulledChange {
  type: string;
  record: Record<string, unknown>;
  serverVersion: number;
}

export interface PullResult {
  changes: PulledChange[];
  /** Versión hasta la que se entregó: el dispositivo la manda como `since` la próxima vez (RF-15). */
  cursor: number;
  hasMore: boolean;
}

/** Caso de uso: entregar a un dispositivo los cambios que le faltan (RF-14). */
export class PullChanges {
  constructor(private readonly store: SyncStore) {}

  async execute(userId: string, since: number, limit: number): Promise<PullResult> {
    // Se pide uno de más para saber si quedan cambios sin entregar.
    const rows = await this.store.changesSince(userId, since, limit + 1);
    const page = rows.slice(0, limit);
    return {
      changes: page.map((row) => ({ type: row.type, record: row.data, serverVersion: row.serverVersion })),
      cursor: page.at(-1)?.serverVersion ?? since,
      hasMore: rows.length > limit,
    };
  }
}
