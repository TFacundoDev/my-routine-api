import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { DAILY_LIMITS } from "../domain/ai-quota";
import type { Meaning, Sentence } from "../domain/entry";
import { AiQuota } from "./ai-quota";
import { DictionaryStore } from "./dictionary-store";
import { LookUpWord } from "./look-up-word";
import { SuggestSentences } from "./suggest-sentences";
import { MemoryUseCounter } from "./testing";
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
let counter: MemoryUseCounter;
let quota: AiQuota;
beforeEach(() => {
  store = new MemoryStore();
  expert = new FakeExpert();
  counter = new MemoryUseCounter();
  quota = new AiQuota(counter, { now: () => new Date("2026-12-27T15:00:00Z") }, () => Promise.resolve(false));
});

describe("buscar los significados", () => {
  it("la segunda vez sale de lo guardado, sin consultar al servicio", async () => {
    const lookUp = new LookUpWord(store, expert, quota);
    expect(await lookUp.execute("ana", "branch")).toEqual(ok([rama]));
    expect(await lookUp.execute("ana", "branch")).toEqual(ok([rama]));
    expect(expert.meanings).toHaveBeenCalledTimes(1);
  });

  it("ni una falla ni una palabra que no existe quedan guardadas", async () => {
    const lookUp = new LookUpWord(store, expert, quota);
    expert.meanings.mockResolvedValueOnce(fail("unavailable")).mockResolvedValueOnce(ok([]));
    expect(await lookUp.execute("ana", "branch")).toEqual(fail("unavailable"));
    expect(await lookUp.execute("ana", "asdfg")).toEqual(ok([]));
    expect(store.entries.size).toBe(0);
  });
});

describe("traducir una oración", () => {
  it("se responde, pero no queda guardada para los demás", async () => {
    const lookUp = new LookUpWord(store, expert, quota);
    expect(await lookUp.execute("ana", "Are you here for a hang?")).toEqual(ok([rama]));
    expect(store.entries.size).toBe(0);
  });
});

describe("sugerir oraciones", () => {
  it("las de un significado del diccionario se guardan para todos", async () => {
    store.entries.set("branch", [rama]);
    const suggest = new SuggestSentences(store, expert, quota);
    await suggest.execute("ana", "branch", "rama");
    expect(await suggest.execute("ana", "branch", "rama")).toEqual(ok([example]));
    expect(expert.sentences).toHaveBeenCalledTimes(1);
  });

  it("si la persona escribió su propio significado, no se comparten", async () => {
    store.entries.set("branch", [rama]);
    expect(await new SuggestSentences(store, expert, quota).execute("ana", "branch", "mi significado")).toEqual(ok([example]));
    expect(store.examples.size).toBe(0);
  });
});

describe("límite por día", () => {
  it("cuenta aparte las palabras y las oraciones, y lo ya guardado no gasta", async () => {
    const [lookUp, suggest] = [new LookUpWord(store, expert, quota), new SuggestSentences(store, expert, quota)];
    for (let i = 0; i < DAILY_LIMITS.word; i++) await lookUp.execute("ana", `word${"a".repeat(i)}`);
    expect(await lookUp.execute("ana", "branch")).toEqual(fail("limit"));
    expect(await lookUp.execute("ana", "word")).toEqual(ok([rama]));
    // Traducir una oración y pedir una de ejemplo cuentan juntas.
    expect((await lookUp.execute("ana", "Are you here for a hang?")).ok).toBe(true);
    for (let i = 1; i < DAILY_LIMITS.sentence; i++) await suggest.execute("ana", "word", `significado ${i}`);
    expect(await suggest.execute("ana", "word", "otro")).toEqual(fail("limit"));
  });
});
