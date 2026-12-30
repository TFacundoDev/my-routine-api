import { Module } from "@nestjs/common";
import { Accounts, AccountsModule } from "@/modules/accounts";
import { Clock } from "@/shared/application/clock";
import { ENV } from "@/shared/config/config.module";
import type { Env } from "@/shared/config/env";
import { DATABASE, type Database } from "@/shared/database/database.module";
import { AiUsageController } from "./api/ai-usage.controller";
import { DictionaryController } from "./api/dictionary.controller";
import { AudioStore } from "./application/audio-store";
import { DictionaryStore } from "./application/dictionary-store";
import { GetAiUsage } from "./application/get-ai-usage";
import { LookUpWord } from "./application/look-up-word";
import { Pronounce } from "./application/pronounce";
import { SuggestSentences } from "./application/suggest-sentences";
import { Voice } from "./application/voice";
import { WordExpert } from "./application/word-expert";
import { DrizzleAudioStore } from "./infrastructure/drizzle-audio-store";
import { DrizzleDictionaryStore } from "./infrastructure/drizzle-dictionary-store";
import { GeminiVoice } from "./infrastructure/gemini-voice";
import { GeminiWordExpert } from "./infrastructure/gemini-word-expert";

/** Acá se elige qué adaptador cumple cada puerto: para cambiar Gemini por otro servicio, se cambia una línea. */
@Module({
  imports: [AccountsModule],
  controllers: [DictionaryController, AiUsageController],
  providers: [
    { provide: DictionaryStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleDictionaryStore(db) },
    {
      provide: WordExpert,
      inject: [ENV],
      useFactory: (env: Env) => new GeminiWordExpert({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL }),
    },
    {
      provide: LookUpWord,
      inject: [DictionaryStore, WordExpert],
      useFactory: (store: DictionaryStore, expert: WordExpert) => new LookUpWord(store, expert),
    },
    {
      provide: SuggestSentences,
      inject: [DictionaryStore, WordExpert],
      useFactory: (store: DictionaryStore, expert: WordExpert) => new SuggestSentences(store, expert),
    },
    { provide: AudioStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleAudioStore(db) },
    {
      provide: Voice,
      inject: [ENV],
      useFactory: (env: Env) => new GeminiVoice({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_VOICE_MODEL, voice: env.GEMINI_VOICE }),
    },
    {
      provide: Pronounce,
      inject: [AudioStore, Voice, Clock, Accounts],
      useFactory: (store: AudioStore, voice: Voice, clock: Clock, accounts: Accounts) =>
        new Pronounce(store, voice, clock, (userId) => accounts.allows(userId, "admin")),
    },
    { provide: GetAiUsage, inject: [AudioStore, Clock], useFactory: (store: AudioStore, clock: Clock) => new GetAiUsage(store, clock) },
  ],
})
export class DictionaryModule {}
