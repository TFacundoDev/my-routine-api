import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { RANKS } from "../domain/rank";

/** El rango de cada cuenta a la que se le cambió. Sin fila: el de una cuenta nueva. */
export const userRanksTable = pgTable("user_ranks", {
  userId: uuid("user_id").primaryKey(),
  rank: text("rank", { enum: RANKS }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});
