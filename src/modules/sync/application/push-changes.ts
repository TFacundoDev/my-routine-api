import type { Clock } from "@/shared/application/clock";
import type { BaseRecord } from "@/shared/domain/record";
import { decideWrite, naturalKeyWinner, supersede } from "../domain/conflicts";
import { mergeFields, sameContent } from "../domain/field-merge";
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

    if (syncable.mergeFields && record.deletedAt === null) {
      const merged = await this.applyMerged(tx, type, record, stored, syncable.mergeFields, syncable.naturalKey?.(record) ?? null);
      if (merged) return merged;
    }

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

  /**
   * Tipos que se combinan por campo: si ya hay una versión viva (con el mismo id o la misma clave
   * natural), se junta campo por campo con la que llega. Lo combinado se guarda con una fecha más
   * nueva que las dos, así todos los dispositivos lo bajan. Devuelve null si no hay con qué combinar.
   */
  private async applyMerged(
    tx: SyncTransaction,
    type: string,
    record: BaseRecord,
    stored: Awaited<ReturnType<SyncTransaction["find"]>>,
    fields: readonly string[],
    naturalKey: string | null,
  ): Promise<ChangeResult | null> {
    const target =
      stored && stored.deletedAt === null ? stored : naturalKey !== null ? await tx.findLiveByNaturalKey(type, naturalKey) : null;
    if (!target || (target.id !== record.id && stored)) return null;

    const current = target.data as BaseRecord & Record<string, unknown>;
    const incoming = record as BaseRecord & Record<string, unknown>;
    const combined = { ...mergeFields(incoming, current, fields), id: current.id, createdAt: current.createdAt };
    const sameRecord = target.id === record.id;

    if (!sameContent(combined, current)) {
      // Si lo que llega ya es lo combinado y es más nuevo, se guarda tal cual; si no, con fecha nueva.
      const asIs = sameRecord && sameContent(combined, incoming) && new Date(record.updatedAt) > target.updatedAt;
      const at = Math.max(new Date(record.updatedAt).getTime(), target.updatedAt.getTime(), this.clock.now().getTime()) + 1;
      const toSave = asIs ? record : { ...combined, updatedAt: new Date(at).toISOString() };
      await tx.save(type, this.toRow(toSave, naturalKey));
    }
    if (sameRecord) {
      const status: ChangeStatus = sameContent(combined, current)
        ? new Date(record.updatedAt).getTime() === target.updatedAt.getTime()
          ? "unchanged"
          : "stale"
        : "applied";
      return { type, id: record.id, status };
    }
    // Llegó otro registro con la misma clave (ej. el mismo día creado en otro dispositivo): sus cambios
    // ya quedaron en el que estaba, y este se marca borrado para que el dispositivo lo elimine.
    await tx.save(type, this.toRow(supersede(record, this.clock.now()), naturalKey));
    return { type, id: record.id, status: "superseded" };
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
