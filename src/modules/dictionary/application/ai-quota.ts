import type { Clock } from "@/shared/application/clock";
import { fail, type Result } from "@/shared/domain/result";
import { type AiUse, DAILY_LIMITS, quotaDay } from "../domain/ai-quota";
import type { UseCounter } from "./use-counter";

/** El límite por día de cada usuario. Todo pedido que gasta cupo de la IA pasa por acá. */
export class AiQuota {
  constructor(
    private readonly counter: UseCounter,
    private readonly clock: Clock,
    private readonly isUnlimited: (userId: string) => Promise<boolean>,
  ) {}

  /** Hace el pedido si queda lugar. Uno que falla no se cuenta; los de un admin sí, para el total del panel. */
  async spend<T, E>(userId: string, use: AiUse, request: () => Promise<Result<T, E>>): Promise<Result<T, E | "limit">> {
    const day = quotaDay(this.clock.now());
    const reached = (await this.counter.usedOn(userId, day, use)) >= DAILY_LIMITS[use];
    if (reached && !(await this.isUnlimited(userId))) return fail("limit");

    const answer = await request();
    if (answer.ok) await this.counter.add(userId, day, use);
    return answer;
  }
}
