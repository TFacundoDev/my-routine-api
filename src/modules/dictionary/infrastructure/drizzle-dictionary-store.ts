import { and, eq } from "drizzle-orm";
import type { Database } from "@/shared/database/database.module";
import { DictionaryStore } from "../application/dictionary-store";
import type { Meaning, Sentence } from "../domain/entry";
import { dictionaryEntriesTable as entries, dictionarySentencesTable as examples } from "./tables";

/** Adaptador: el diccionario en PostgreSQL. */
export class DrizzleDictionaryStore extends DictionaryStore {
  constructor(private readonly db: Database) {
    super();
  }

  async findMeanings(word: string): Promise<Meaning[] | null> {
    const [row] = await this.db.select({ meanings: entries.meanings }).from(entries).where(eq(entries.word, word));
    return row?.meanings ?? null;
  }

  async saveMeanings(word: string, meanings: Meaning[]): Promise<void> {
    await this.db.insert(entries).values({ word, meanings }).onConflictDoNothing();
  }

  async findSentences(word: string, meaning: string): Promise<Sentence[] | null> {
    const [row] = await this.db
      .select({ sentences: examples.sentences })
      .from(examples)
      .where(and(eq(examples.word, word), eq(examples.meaning, meaning)));
    return row?.sentences ?? null;
  }

  async saveSentences(word: string, meaning: string, sentences: Sentence[]): Promise<void> {
    await this.db.insert(examples).values({ word, meaning, sentences }).onConflictDoNothing();
  }
}
