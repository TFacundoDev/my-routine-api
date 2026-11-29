/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { englishSessionRecordSchema, wordRecordSchema } from "./domain/records";
import { englishSessionsTable, wordsTable } from "./infrastructure/tables";

export const englishSyncableTypes: SyncableType[] = [
  {
    type: "englishSessions",
    schema: englishSessionRecordSchema,
    table: englishSessionsTable,
  },
  {
    type: "words",
    schema: wordRecordSchema,
    table: wordsTable,
  },
];
