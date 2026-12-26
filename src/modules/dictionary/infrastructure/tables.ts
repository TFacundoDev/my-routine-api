import { jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { Meaning, Sentence } from "../domain/entry";

/** Significados por palabra normalizada. Sin usuario: es de todos. La clave primaria evita repetidas. */
export const dictionaryEntriesTable = pgTable("dictionary_entries", {
  word: text("word").primaryKey(),
  meanings: jsonb("meanings").$type<Meaning[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

/** Oraciones de ejemplo, por palabra y significado. */
export const dictionarySentencesTable = pgTable(
  "dictionary_sentences",
  {
    word: text("word").notNull(),
    meaning: text("meaning").notNull(),
    sentences: jsonb("sentences").$type<Sentence[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ name: "dictionary_sentences_pkey", columns: [t.word, t.meaning] })],
);
