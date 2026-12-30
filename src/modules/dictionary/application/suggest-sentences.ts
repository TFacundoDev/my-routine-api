import { ok, type Result } from "@/shared/domain/result";
import type { Sentence } from "../domain/entry";
import type { AiQuota } from "./ai-quota";
import type { DictionaryStore } from "./dictionary-store";
import type { ExpertError, WordExpert } from "./word-expert";

/** Oraciones para una palabra con un significado. Se piden varias juntas, así "otra" no gasta un pedido más. */
export class SuggestSentences {
  constructor(
    private readonly store: DictionaryStore,
    private readonly expert: WordExpert,
    private readonly quota: AiQuota,
  ) {}

  async execute(userId: string, word: string, meaning: string): Promise<Result<Sentence[], ExpertError | "limit">> {
    // Solo se comparten las de un significado del diccionario. Si la persona escribió el suyo,
    // las oraciones son para ella: no se guardan ni las ven los demás.
    const shared = (await this.store.findMeanings(word))?.some((m) => m.translation === meaning) ?? false;
    if (shared) {
      const known = await this.store.findSentences(word, meaning);
      if (known) return ok(known);
    }
    const answer = await this.quota.spend(userId, "sentence", () => this.expert.sentences(word, meaning));
    if (shared && answer.ok && answer.value.length > 0) await this.store.saveSentences(word, meaning, answer.value);
    return answer;
  }
}
