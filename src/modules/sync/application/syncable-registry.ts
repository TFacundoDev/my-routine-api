import type { SyncableType } from "../domain/syncable-type";

/** Los tipos de registro que aporta cada módulo, buscables por nombre. */
export class SyncableRegistry {
  private readonly byType: Map<string, SyncableType>;

  constructor(types: SyncableType[]) {
    this.byType = new Map(types.map((t) => [t.type, t]));
    if (this.byType.size !== types.length) throw new Error("Hay tipos de sincronización repetidos");
  }

  get(type: string): SyncableType | undefined {
    return this.byType.get(type);
  }

  all(): SyncableType[] {
    return [...this.byType.values()];
  }
}
