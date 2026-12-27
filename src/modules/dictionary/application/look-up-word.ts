import { ok, type Result } from "@/shared/domain/result";
import { isShareable, type Meaning } from "../domain/entry";
import type { DictionaryStore } from "./dictionary-store";
import type { ExpertError, WordExpert } from "./word-expert";

/** Los significados de una palabra, una expresión o una oración: primero lo guardado; si no está, se consulta y queda para la próxima. */
export class LookUpWord {
  constructor(
    private readonly store: DictionaryStore,
    private readonly expert: WordExpert,
  ) {}

  async execute(word: string): Promise<Result<Meaning[], ExpertError>> {
    // Una oración es de quien la escribió: se traduce, pero no se guarda para los demás.
    const shared = isShareable(word);
    const known = shared ? await this.store.findMeanings(word) : null;
    if (known) return ok(known);

    const answer = await this.expert.meanings(word);
    // Ni los errores ni las palabras que no existen se guardan: podrían ser una falla del momento.
    if (shared && answer.ok && answer.value.length > 0) await this.store.saveMeanings(word, answer.value);
    return answer;
  }
}
