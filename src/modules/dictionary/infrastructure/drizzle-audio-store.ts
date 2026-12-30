import { and, eq, sql, sum } from "drizzle-orm";
import type { Database } from "@/shared/database/database.module";
import { AudioStore } from "../application/audio-store";
import { dictionaryAudiosTable as audios, dictionaryAudioUsesTable as uses } from "./tables";

/** Adaptador: los audios y el conteo por día en PostgreSQL. */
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

  async usedOn(userId: string, day: string): Promise<number> {
    const [row] = await this.db
      .select({ count: uses.count })
      .from(uses)
      .where(and(eq(uses.userId, userId), eq(uses.day, day)));
    return row?.count ?? 0;
  }

  async totalUsedOn(day: string): Promise<number> {
    const [row] = await this.db
      .select({ total: sum(uses.count) })
      .from(uses)
      .where(eq(uses.day, day));
    return Number(row?.total ?? 0);
  }

  count(): Promise<number> {
    return this.db.$count(audios);
  }

  async addUse(userId: string, day: string): Promise<void> {
    await this.db
      .insert(uses)
      .values({ userId, day, count: 1 })
      .onConflictDoUpdate({ target: [uses.userId, uses.day], set: { count: sql`${uses.count} + 1` } });
  }
}
