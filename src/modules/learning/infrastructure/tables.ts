import { syncTable } from "@/modules/sync";

export const topicsTable = syncTable("topics");
export const topicItemsTable = syncTable("topic_items");
export const inboxItemsTable = syncTable("inbox_items");
