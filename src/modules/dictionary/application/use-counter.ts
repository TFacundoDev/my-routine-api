import type { AiUse } from "../domain/ai-quota";

/** Puerto: cuántos pedidos de cada tipo hizo cada usuario por día. */
export abstract class UseCounter {
  abstract usedOn(userId: string, day: string, use: AiUse): Promise<number>;
  abstract add(userId: string, day: string, use: AiUse): Promise<void>;
  /** Los que hicieron entre todos ese día. */
  abstract totalOn(day: string, use: AiUse): Promise<number>;
}
