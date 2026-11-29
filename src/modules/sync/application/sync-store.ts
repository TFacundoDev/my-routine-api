/** Un registro tal como está guardado. */
export interface StoredRecord {
  type: string;
  id: string;
  data: Record<string, unknown>;
  updatedAt: Date;
  deletedAt: Date | null;
  serverVersion: number;
}

export interface RecordToSave {
  id: string;
  data: Record<string, unknown>;
  updatedAt: Date;
  deletedAt: Date | null;
  naturalKey: string | null;
}

/** Operaciones dentro de una transacción, siempre sobre los datos de un solo usuario. */
export interface SyncTransaction {
  find(type: string, id: string): Promise<StoredRecord | null>;
  findLiveByNaturalKey(type: string, naturalKey: string): Promise<StoredRecord | null>;
  /** Guarda (crea o reemplaza) y devuelve la nueva versión de servidor. */
  save(type: string, record: RecordToSave): Promise<number>;
}

/** Puerto de almacenamiento de la sincronización. */
export abstract class SyncStore {
  /**
   * Ejecuta el trabajo en una transacción exclusiva del usuario: dos envíos del mismo usuario
   * no se mezclan, así las versiones quedan en el orden en que se confirman.
   */
  abstract transaction<T>(userId: string, work: (tx: SyncTransaction) => Promise<T>): Promise<T>;
  /** Registros del usuario con versión mayor a `since`, de menor a mayor, hasta `limit`. */
  abstract changesSince(userId: string, since: number, limit: number): Promise<StoredRecord[]>;
}
