import { and, eq, sql, sum } from "drizzle-orm";
import type { Database } from "@/shared/database/database.module";
import { UseCounter } from "../application/use-counter";
import type { AiUse } from "../domain/ai-quota";
import { aiUsesTable as uses } from "./tables";

/** Adaptador: el conteo por usuario, día y tipo en PostgreSQL. */
export class DrizzleUseCounter extends UseCounter {
  constructor(private readonly db: Database) {
    super();
  }

  async usedOn(userId: string, day: string, use: AiUse): Promise<number> {
    const [row] = await this.db
      .select({ count: uses.count })
      .from(uses)
      .where(and(eq(uses.userId, userId), eq(uses.day, day), eq(uses.use, use)));
    return row?.count ?? 0;
  }

  async totalOn(day: string, use: AiUse): Promise<number> {
    const [row] = await this.db
      .select({ total: sum(uses.count) })
      .from(uses)
      .where(and(eq(uses.day, day), eq(uses.use, use)));
    return Number(row?.total ?? 0);
  }

  async add(userId: string, day: string, use: AiUse): Promise<void> {
    await this.db
      .insert(uses)
      .values({ userId, day, use, count: 1 })
      .onConflictDoUpdate({ target: [uses.userId, uses.day, uses.use], set: { count: sql`${uses.count} + 1` } });
  }
}
