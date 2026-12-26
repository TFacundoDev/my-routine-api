import type { Meaning, Sentence } from "../domain/entry";

/**
 * Puerto: el diccionario guardado, compartido por todos los usuarios. Solo guarda lo que respondió
 * el servicio externo, nunca lo que escribió alguien. Las palabras llegan ya normalizadas.
 */
export abstract class DictionaryStore {
  abstract findMeanings(word: string): Promise<Meaning[] | null>;
  /** Si otro pedido la guardó mientras tanto, queda la que estaba. */
  abstract saveMeanings(word: string, meanings: Meaning[]): Promise<void>;
  abstract findSentences(word: string, meaning: string): Promise<Sentence[] | null>;
  abstract saveSentences(word: string, meaning: string, sentences: Sentence[]): Promise<void>;
}
