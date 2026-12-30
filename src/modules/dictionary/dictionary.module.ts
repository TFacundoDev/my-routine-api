import { Module } from "@nestjs/common";
import { Accounts, AccountsModule } from "@/modules/accounts";
import { Clock } from "@/shared/application/clock";
import { ENV } from "@/shared/config/config.module";
import type { Env } from "@/shared/config/env";
import { DATABASE, type Database } from "@/shared/database/database.module";
import { AiUsageController } from "./api/ai-usage.controller";
import { DictionaryController } from "./api/dictionary.controller";
import { AiQuota } from "./application/ai-quota";
import { AudioStore } from "./application/audio-store";
import { DictionaryStore } from "./application/dictionary-store";
import { GetAiUsage } from "./application/get-ai-usage";
import { LookUpWord } from "./application/look-up-word";
import { Pronounce } from "./application/pronounce";
import { SuggestSentences } from "./application/suggest-sentences";
import { UseCounter } from "./application/use-counter";
import { Voice } from "./application/voice";
import { WordExpert } from "./application/word-expert";
import { DrizzleAudioStore } from "./infrastructure/drizzle-audio-store";
import { DrizzleDictionaryStore } from "./infrastructure/drizzle-dictionary-store";
import { DrizzleUseCounter } from "./infrastructure/drizzle-use-counter";
import { GeminiVoice } from "./infrastructure/gemini-voice";
import { GeminiWordExpert } from "./infrastructure/gemini-word-expert";

/** Acá se elige qué adaptador cumple cada puerto: para cambiar Gemini por otro servicio, se cambia una línea. */
@Module({
  imports: [AccountsModule],
  controllers: [DictionaryController, AiUsageController],
  providers: [
    { provide: UseCounter, inject: [DATABASE], useFactory: (db: Database) => new DrizzleUseCounter(db) },
    {
      provide: AiQuota,
      inject: [UseCounter, Clock, Accounts],
      useFactory: (counter: UseCounter, clock: Clock, accounts: Accounts) =>
        new AiQuota(counter, clock, (userId) => accounts.allows(userId, "admin")),
    },
    { provide: DictionaryStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleDictionaryStore(db) },
    {
      provide: WordExpert,
      inject: [ENV],
      useFactory: (env: Env) => new GeminiWordExpert({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL }),
    },
    {
      provide: LookUpWord,
      inject: [DictionaryStore, WordExpert, AiQuota],
      useFactory: (store: DictionaryStore, expert: WordExpert, quota: AiQuota) => new LookUpWord(store, expert, quota),
    },
    {
      provide: SuggestSentences,
      inject: [DictionaryStore, WordExpert, AiQuota],
      useFactory: (store: DictionaryStore, expert: WordExpert, quota: AiQuota) => new SuggestSentences(store, expert, quota),
    },
    { provide: AudioStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleAudioStore(db) },
    {
      provide: Voice,
      inject: [ENV],
      useFactory: (env: Env) => new GeminiVoice({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_VOICE_MODEL, voice: env.GEMINI_VOICE }),
    },
    {
      provide: Pronounce,
      inject: [AudioStore, Voice, AiQuota],
      useFactory: (store: AudioStore, voice: Voice, quota: AiQuota) => new Pronounce(store, voice, quota),
    },
    {
      provide: GetAiUsage,
      inject: [AudioStore, UseCounter, Clock],
      useFactory: (store: AudioStore, counter: UseCounter, clock: Clock) => new GetAiUsage(store, counter, clock),
    },
  ],
})
export class DictionaryModule {}
