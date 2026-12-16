/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import {
  inboxItemRecordSchema,
  projectRecordSchema,
  studyLogRecordSchema,
  topicItemRecordSchema,
  topicRecordSchema,
} from "./domain/records";
import { inboxItemsTable, projectsTable, studyLogsTable, topicItemsTable, topicsTable } from "./infrastructure/tables";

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
  {
    type: "projects",
    schema: projectRecordSchema,
    table: projectsTable,
  },
  {
    type: "studyLogs",
    schema: studyLogRecordSchema,
    // Una sola vez por día cada concepto o proyecto.
    naturalKey: (r) => `${String(r.date)}|${String(r.target)}|${String(r.refId)}`,
    table: studyLogsTable,
  },
];
