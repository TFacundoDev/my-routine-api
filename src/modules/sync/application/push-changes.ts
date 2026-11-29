import type { Clock } from "@/shared/application/clock";
import type { BaseRecord } from "@/shared/domain/record";
import { decideWrite, naturalKeyWinner, supersede } from "../domain/conflicts";
import type { SyncStore, SyncTransaction } from "./sync-store";
import type { SyncableRegistry } from "./syncable-registry";

export interface IncomingChange {
  type: string;
  record: unknown;
}

export type ChangeStatus =
  /** Se guardó. */
  | "applied"
  /** Ya estaba igual: no hizo falta guardar. */
  | "unchanged"
  /** La API tiene una versión más nueva: el dispositivo la recibe en el próximo pull. */
  | "stale"
  /** Otro registro con la misma clave natural era más nuevo: este quedó borrado. */
  | "superseded"
  /** No cumple las reglas de su tipo. */
  | "rejected";

export interface ChangeResult {
  type: string;
  id: string | null;
  status: ChangeStatus;
  errors?: string[];
}

/** Caso de uso: recibir un lote de cambios de un dispositivo (RF-10 a RF-17). */
export class PushChanges {
  constructor(
    private readonly registry: SyncableRegistry,
    private readonly store: SyncStore,
    private readonly clock: Clock,
  ) {}

  async execute(userId: string, changes: IncomingChange[]): Promise<ChangeResult[]> {
    // Primero se valida todo, fuera de la transacción: un registro inválido no frena al resto (RF-16).
    const validated = changes.map((change) => this.validate(change));

    return this.store.transaction(userId, async (tx) => {
      const results: ChangeResult[] = [];
      for (const item of validated) {
        if (item.kind === "rejected") results.push(item.result);
        else results.push(await this.apply(tx, item.type, item.record));
      }
      return results;
    });
  }

  private validate(
    change: IncomingChange,
  ): { kind: "rejected"; result: ChangeResult } | { kind: "valid"; type: string; record: BaseRecord } {
    const id = typeof change.record === "object" && change.record !== null ? ((change.record as { id?: unknown }).id ?? null) : null;
    const reject = (errors: string[]) => ({
      kind: "rejected" as const,
      result: { type: change.type, id: typeof id === "string" ? id : null, status: "rejected" as const, errors },
    });

    const syncable = this.registry.get(change.type);
    if (!syncable) return reject([`Tipo desconocido: ${change.type}`]);
    const parsed = syncable.schema.safeParse(change.record);
    if (!parsed.success) return reject(parsed.error.issues.map((issue) => `${issue.path.join(".") || "registro"}: ${issue.message}`));
    return { kind: "valid", type: change.type, record: parsed.data };
  }

  private async apply(tx: SyncTransaction, type: string, record: BaseRecord): Promise<ChangeResult> {
    const syncable = this.registry.get(type)!;
    const updatedAt = new Date(record.updatedAt);
    const stored = await tx.find(type, record.id);

    const decision = decideWrite(updatedAt, stored?.updatedAt ?? null);
    if (decision !== "apply") return { type, id: record.id, status: decision };

    const naturalKey = syncable.naturalKey?.(record) ?? null;
    let toSave = record;
    let status: ChangeStatus = "applied";

    if (naturalKey !== null && record.deletedAt === null) {
      const existing = await tx.findLiveByNaturalKey(type, naturalKey);
      if (existing && existing.id !== record.id) {
        if (naturalKeyWinner(updatedAt, existing.updatedAt) === "incoming") {
          const loser = supersede(existing.data as BaseRecord, this.clock.now());
          await tx.save(type, this.toRow(loser, naturalKey));
        } else {
          toSave = supersede(record, this.clock.now());
          status = "superseded";
        }
      }
    }

    await tx.save(type, this.toRow(toSave, naturalKey));
    return { type, id: record.id, status };
  }

  private toRow(record: BaseRecord, naturalKey: string | null) {
    return {
      id: record.id,
      data: record as Record<string, unknown>,
      updatedAt: new Date(record.updatedAt),
      deletedAt: record.deletedAt === null ? null : new Date(record.deletedAt),
      naturalKey,
    };
  }
}
