/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import {
  inboxItemRecordSchema,
  learningNoteRecordSchema,
  projectRecordSchema,
  studyLogKey,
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
    naturalKey: studyLogKey,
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
