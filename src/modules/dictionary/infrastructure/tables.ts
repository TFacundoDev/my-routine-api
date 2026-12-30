import { customType, date, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { AiUse } from "../domain/ai-quota";
import type { Meaning, Sentence } from "../domain/entry";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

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

/** Cada palabra o expresión leída por la voz de IA (WAV). Sin usuario: es de todos. */
export const dictionaryAudiosTable = pgTable("dictionary_audios", {
  word: text("word").primaryKey(),
  audio: bytea("audio").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

/** Cuántos pedidos de IA de cada tipo hizo cada usuario por día, para que uno solo no gaste el cupo de todos. */
export const aiUsesTable = pgTable(
  "ai_uses",
  {
    userId: uuid("user_id").notNull(),
    day: date("day").notNull(),
    use: text("use").$type<AiUse>().notNull(),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ name: "ai_uses_pkey", columns: [t.userId, t.day, t.use] })],
);
