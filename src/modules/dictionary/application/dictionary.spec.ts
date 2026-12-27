import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import type { Meaning, Sentence } from "../domain/entry";
import { DictionaryStore } from "./dictionary-store";
import { LookUpWord } from "./look-up-word";
import { SuggestSentences } from "./suggest-sentences";
import { WordExpert } from "./word-expert";

class MemoryStore extends DictionaryStore {
  readonly entries = new Map<string, Meaning[]>();
  readonly examples = new Map<string, Sentence[]>();
  findMeanings = (word: string) => Promise.resolve(this.entries.get(word) ?? null);
  saveMeanings = (word: string, meanings: Meaning[]) => Promise.resolve(void this.entries.set(word, meanings));
  findSentences = (word: string, meaning: string) => Promise.resolve(this.examples.get(`${word}|${meaning}`) ?? null);
  saveSentences = (word: string, meaning: string, list: Sentence[]) => Promise.resolve(void this.examples.set(`${word}|${meaning}`, list));
}

const rama: Meaning = { translation: "rama", partOfSpeech: "noun", context: "en Git, una línea de trabajo separada" };
const example: Sentence = { text: "I pushed the branch.", translation: "Subí la rama." };

class FakeExpert extends WordExpert {
  meanings = vi.fn<WordExpert["meanings"]>(() => Promise.resolve(ok([rama])));
  sentences = vi.fn<WordExpert["sentences"]>(() => Promise.resolve(ok([example])));
}

let store: MemoryStore;
let expert: FakeExpert;
beforeEach(() => {
  store = new MemoryStore();
  expert = new FakeExpert();
});

describe("buscar los significados", () => {
  it("la segunda vez sale de lo guardado, sin consultar al servicio", async () => {
    const lookUp = new LookUpWord(store, expert);
    expect(await lookUp.execute("branch")).toEqual(ok([rama]));
    expect(await lookUp.execute("branch")).toEqual(ok([rama]));
    expect(expert.meanings).toHaveBeenCalledTimes(1);
  });

  it("ni una falla ni una palabra que no existe quedan guardadas", async () => {
    const lookUp = new LookUpWord(store, expert);
    expert.meanings.mockResolvedValueOnce(fail("unavailable")).mockResolvedValueOnce(ok([]));
    expect(await lookUp.execute("branch")).toEqual(fail("unavailable"));
    expect(await lookUp.execute("asdfg")).toEqual(ok([]));
    expect(store.entries.size).toBe(0);
  });
});

describe("traducir una oración", () => {
  it("se responde, pero no queda guardada para los demás", async () => {
    const lookUp = new LookUpWord(store, expert);
    expect(await lookUp.execute("Are you here for a hang?")).toEqual(ok([rama]));
    expect(store.entries.size).toBe(0);
  });
});

describe("sugerir oraciones", () => {
  it("las de un significado del diccionario se guardan para todos", async () => {
    store.entries.set("branch", [rama]);
    const suggest = new SuggestSentences(store, expert);
    await suggest.execute("branch", "rama");
    expect(await suggest.execute("branch", "rama")).toEqual(ok([example]));
    expect(expert.sentences).toHaveBeenCalledTimes(1);
  });

  it("si la persona escribió su propio significado, no se comparten", async () => {
    store.entries.set("branch", [rama]);
    expect(await new SuggestSentences(store, expert).execute("branch", "mi significado")).toEqual(ok([example]));
    expect(store.examples.size).toBe(0);
  });
});
