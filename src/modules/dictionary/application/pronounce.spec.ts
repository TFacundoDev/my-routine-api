import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { NEW_AUDIOS_PER_DAY } from "../domain/voice-quota";
import { AudioStore } from "./audio-store";
import { Pronounce } from "./pronounce";

class MemoryAudioStore extends AudioStore {
  audios = new Map<string, Buffer>();
  uses = new Map<string, number>();
  find = (text: string) => Promise.resolve(this.audios.get(text) ?? null);
  save = (text: string, audio: Buffer) => Promise.resolve(void this.audios.set(text, audio));
  usedOn = (userId: string, day: string) => Promise.resolve(this.uses.get(`${userId} ${day}`) ?? 0);
  totalUsedOn = (day: string) => Promise.resolve([...this.uses].reduce((sum, [key, n]) => (key.endsWith(day) ? sum + n : sum), 0));
  count = () => Promise.resolve(this.audios.size);
  addUse = async (userId: string, day: string) => void this.uses.set(`${userId} ${day}`, (await this.usedOn(userId, day)) + 1);
}

const audio = Buffer.from("RIFF");
const say = vi.fn(() => Promise.resolve<ReturnType<typeof ok<Buffer>> | ReturnType<typeof fail<"unavailable">>>(ok(audio)));
let now = new Date("2026-12-27T15:00:00Z");
let store: MemoryAudioStore;
let pronounce: Pronounce;

beforeEach(() => {
  say.mockClear();
  now = new Date("2026-12-27T15:00:00Z");
  store = new MemoryAudioStore();
  pronounce = new Pronounce(store, { say }, { now: () => now }, (id) => Promise.resolve(id === "facu"));
});

async function spendTheDay(user: string) {
  for (let i = 0; i < NEW_AUDIOS_PER_DAY; i++) expect((await pronounce.execute(user, `word${"a".repeat(i)}`)).ok).toBe(true);
}

describe("leer con la voz de IA", () => {
  it("una palabra se genera una sola vez para todos", async () => {
    await pronounce.execute("ana", "branch");
    expect(await pronounce.execute("beto", "branch")).toEqual(ok(audio));
    expect(say).toHaveBeenCalledTimes(1);
    expect(store.uses.size).toBe(1);
  });

  it("una oración se lee, pero no se guarda para los demás", async () => {
    expect(await pronounce.execute("ana", "I live near the park, with Ana.")).toEqual(ok(audio));
    expect(store.audios.size).toBe(0);
  });

  it("pasado el límite del día no genera más, pero lo ya guardado se sigue escuchando; al otro día vuelve", async () => {
    await spendTheDay("ana");
    expect(await pronounce.execute("ana", "branch")).toEqual(fail("limit"));
    expect(await pronounce.execute("ana", "word")).toEqual(ok(audio));
    expect((await pronounce.execute("beto", "branch")).ok).toBe(true);
    now = new Date("2026-12-28T15:00:00Z");
    expect((await pronounce.execute("ana", "merge")).ok).toBe(true);
  });

  it("quien no tiene límite sigue, y lo suyo también cuenta en el total del día", async () => {
    await spendTheDay("facu");
    expect((await pronounce.execute("facu", "branch")).ok).toBe(true);
    expect(await store.totalUsedOn("2026-12-27")).toBe(NEW_AUDIOS_PER_DAY + 1);
  });

  it("si la voz falla, no gasta el límite ni guarda nada", async () => {
    say.mockResolvedValueOnce(fail("unavailable"));
    expect(await pronounce.execute("ana", "branch")).toEqual(fail("unavailable"));
    expect(store.uses.size + store.audios.size).toBe(0);
  });
});
