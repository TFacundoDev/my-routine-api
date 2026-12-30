import { beforeEach, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { DAILY_LIMITS } from "../domain/ai-quota";
import { AiQuota } from "./ai-quota";
import { MemoryUseCounter } from "./testing";

let now: Date;
let counter: MemoryUseCounter;
let quota: AiQuota;
const request = vi.fn(() => Promise.resolve(ok("listo")));

beforeEach(() => {
  request.mockClear();
  now = new Date("2026-12-27T15:00:00Z");
  counter = new MemoryUseCounter();
  quota = new AiQuota(counter, { now: () => now }, (id) => Promise.resolve(id === "facu"));
});

async function spendTheDay(user: string) {
  for (let i = 0; i < DAILY_LIMITS.word; i++) expect(await quota.spend(user, "word", request)).toEqual(ok("listo"));
}

describe("límite de IA por día", () => {
  it("pasado el límite no hace más pedidos de ese tipo, y al otro día vuelve", async () => {
    await spendTheDay("ana");
    expect(await quota.spend("ana", "word", request)).toEqual(fail("limit"));
    expect(request).toHaveBeenCalledTimes(DAILY_LIMITS.word);
    expect((await quota.spend("ana", "sentence", request)).ok).toBe(true);
    expect((await quota.spend("beto", "word", request)).ok).toBe(true);
    now = new Date("2026-12-28T15:00:00Z");
    expect((await quota.spend("ana", "word", request)).ok).toBe(true);
  });

  it("quien no tiene límite sigue, y lo suyo también cuenta en el total del día", async () => {
    await spendTheDay("facu");
    expect((await quota.spend("facu", "word", request)).ok).toBe(true);
    expect(await counter.totalOn("2026-12-27", "word")).toBe(DAILY_LIMITS.word + 1);
  });

  it("un pedido que falla no se cuenta", async () => {
    expect(await quota.spend("ana", "word", () => Promise.resolve(fail("unavailable")))).toEqual(fail("unavailable"));
    expect(counter.uses.size).toBe(0);
  });
});
