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
    table: dayLogsTable,
  },
];
