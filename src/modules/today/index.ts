/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { dayLogRecordSchema } from "./domain/records";
import { dayLogsTable } from "./infrastructure/tables";

export const todaySyncableTypes: SyncableType[] = [
  {
    type: "dayLogs",
    schema: dayLogRecordSchema,
    // Un registro por fecha.
    naturalKey: (r) => String(r.date),
    // Lo marcado, lo salteado y lo agregado se combinan por separado: un dispositivo no pisa lo del otro.
    mergeFields: ["doneBlockIds", "skippedBlockIds", "runKm", "extraBlocks", "summary"],
    table: dayLogsTable,
  },
];
