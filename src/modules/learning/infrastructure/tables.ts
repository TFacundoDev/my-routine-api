import { syncTable } from "@/modules/sync";

export const topicsTable = syncTable("topics");
export const topicItemsTable = syncTable("topic_items");
export const inboxItemsTable = syncTable("inbox_items");
export const projectsTable = syncTable("projects");
export const studyLogsTable = syncTable("study_logs");
export const topicCategoriesTable = syncTable("topic_categories");
export const learningNotesTable = syncTable("learning_notes");
