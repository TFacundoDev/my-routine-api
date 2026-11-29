/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { inboxItemRecordSchema, topicItemRecordSchema, topicRecordSchema } from "./domain/records";
import { topicsTable, topicItemsTable, inboxItemsTable } from "./infrastructure/tables";

export const learningSyncableTypes: SyncableType[] = [
  {
    type: "topics",
    schema: topicRecordSchema,
    table: topicsTable,
  },
  {
    type: "topicItems",
    schema: topicItemRecordSchema,
    table: topicItemsTable,
  },
  {
    type: "inboxItems",
    schema: inboxItemRecordSchema,
    table: inboxItemsTable,
  },
];
