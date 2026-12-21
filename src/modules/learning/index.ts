/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import {
  inboxItemRecordSchema,
  learningNoteRecordSchema,
  projectRecordSchema,
  studyLogRecordSchema,
  topicCategoryRecordSchema,
  topicItemRecordSchema,
  topicRecordSchema,
} from "./domain/records";
import {
  inboxItemsTable,
  learningNotesTable,
  projectsTable,
  studyLogsTable,
  topicCategoriesTable,
  topicItemsTable,
  topicsTable,
} from "./infrastructure/tables";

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
    // Una sola vez por día cada concepto o proyecto (y por bloque, si el día tiene varios de aprendizaje).
    // Sin bloque la clave queda como antes, así los registros viejos no cambian.
    naturalKey: (r) =>
      `${String(r.date)}|${String(r.target)}|${String(r.refId)}${typeof r.blockId === "string" && r.blockId ? `|${r.blockId}` : ""}`,
    table: studyLogsTable,
  },
  {
    type: "topicCategories",
    schema: topicCategoryRecordSchema,
    table: topicCategoriesTable,
  },
  {
    type: "learningNotes",
    schema: learningNoteRecordSchema,
    table: learningNotesTable,
  },
];
