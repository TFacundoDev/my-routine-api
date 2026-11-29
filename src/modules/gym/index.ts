/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { exerciseSwapRecordSchema, routineRecordSchema, setLogRecordSchema } from "./domain/records";
import { setLogsTable, exerciseSwapsTable, routinesTable } from "./infrastructure/tables";

export const gymSyncableTypes: SyncableType[] = [
  {
    type: "setLogs",
    schema: setLogRecordSchema,
    // Una serie por fecha, ejercicio y número.
    naturalKey: (r) => `${String(r.date)}|${String(r.exerciseKey)}|${String(r.setIndex)}`,
    table: setLogsTable,
  },
  {
    type: "exerciseSwaps",
    schema: exerciseSwapRecordSchema,
    // Un reemplazo por ejercicio.
    naturalKey: (r) => String(r.exerciseKey),
    table: exerciseSwapsTable,
  },
  {
    type: "routines",
    schema: routineRecordSchema,
    // La rutina es única por usuario.
    naturalKey: () => "routine",
    table: routinesTable,
  },
];
