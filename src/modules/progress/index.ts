/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { bodyWeightRecordSchema } from "./domain/records";
import { bodyWeightsTable } from "./infrastructure/tables";

export const progressSyncableTypes: SyncableType[] = [
  {
    type: "bodyWeights",
    schema: bodyWeightRecordSchema,
    // Una medición por semana.
    naturalKey: (r) => String(r.weekStart),
    table: bodyWeightsTable,
  },
];
