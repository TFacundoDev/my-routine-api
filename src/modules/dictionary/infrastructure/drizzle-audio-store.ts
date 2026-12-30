import { eq } from "drizzle-orm";
import type { Database } from "@/shared/database/database.module";
import { AudioStore } from "../application/audio-store";
import { dictionaryAudiosTable as audios } from "./tables";

/** Adaptador: los audios en PostgreSQL. */
export class DrizzleAudioStore extends AudioStore {
  constructor(private readonly db: Database) {
    super();
  }

  async find(text: string): Promise<Buffer | null> {
    const [row] = await this.db.select({ audio: audios.audio }).from(audios).where(eq(audios.word, text));
    return row?.audio ?? null;
  }

  async save(text: string, audio: Buffer): Promise<void> {
    await this.db.insert(audios).values({ word: text, audio }).onConflictDoNothing();
  }

  count(): Promise<number> {
    return this.db.$count(audios);
  }
}
