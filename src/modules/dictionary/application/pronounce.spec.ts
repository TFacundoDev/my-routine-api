import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { DAILY_LIMITS } from "../domain/ai-quota";
import { AiQuota } from "./ai-quota";
import { AudioStore } from "./audio-store";
import { Pronounce } from "./pronounce";
import { MemoryUseCounter } from "./testing";

class MemoryAudioStore extends AudioStore {
  audios = new Map<string, Buffer>();
  find = (text: string) => Promise.resolve(this.audios.get(text) ?? null);
  save = (text: string, audio: Buffer) => Promise.resolve(void this.audios.set(text, audio));
  count = () => Promise.resolve(this.audios.size);
}

const audio = Buffer.from("RIFF");
const say = vi.fn(() => Promise.resolve<ReturnType<typeof ok<Buffer>> | ReturnType<typeof fail<"unavailable">>>(ok(audio)));
let store: MemoryAudioStore;
let counter: MemoryUseCounter;
let pronounce: Pronounce;

beforeEach(() => {
  say.mockClear();
  counter = new MemoryUseCounter();
  store = new MemoryAudioStore();
  pronounce = new Pronounce(
    store,
    { say },
    new AiQuota(counter, { now: () => new Date("2026-12-27T15:00:00Z") }, () => Promise.resolve(false)),
  );
});

describe("leer con la voz de IA", () => {
  it("una palabra se genera una sola vez para todos", async () => {
    await pronounce.execute("ana", "branch");
    expect(await pronounce.execute("beto", "branch")).toEqual(ok(audio));
    expect(say).toHaveBeenCalledTimes(1);
    expect(counter.uses.size).toBe(1);
  });

  it("una oración se lee, pero no se guarda para los demás", async () => {
    expect(await pronounce.execute("ana", "I live near the park, with Ana.")).toEqual(ok(audio));
    expect(store.audios.size).toBe(0);
  });

  it("pasado el límite del día no genera más, pero lo ya guardado se sigue escuchando", async () => {
    for (let i = 0; i < DAILY_LIMITS.audio; i++) await pronounce.execute("ana", `word${"a".repeat(i)}`);
    expect(await pronounce.execute("ana", "branch")).toEqual(fail("limit"));
    expect(await pronounce.execute("ana", "word")).toEqual(ok(audio));
  });

  it("si la voz falla, no gasta el límite ni guarda nada", async () => {
    say.mockResolvedValueOnce(fail("unavailable"));
    expect(await pronounce.execute("ana", "branch")).toEqual(fail("unavailable"));
    expect(counter.uses.size + store.audios.size).toBe(0);
  });
});
