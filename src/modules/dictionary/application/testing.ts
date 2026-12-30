import type { AiUse } from "../domain/ai-quota";
import { UseCounter } from "./use-counter";

/** Solo para los tests: el conteo en memoria. */
export class MemoryUseCounter extends UseCounter {
  readonly uses = new Map<string, number>();
  usedOn = (userId: string, day: string, use: AiUse) => Promise.resolve(this.uses.get(`${userId} ${use} ${day}`) ?? 0);
  totalOn = (day: string, use: AiUse) =>
    Promise.resolve([...this.uses].reduce((sum, [key, n]) => (key.endsWith(` ${use} ${day}`) ? sum + n : sum), 0));
  add = async (userId: string, day: string, use: AiUse) =>
    void this.uses.set(`${userId} ${use} ${day}`, (await this.usedOn(userId, day, use)) + 1);
}
