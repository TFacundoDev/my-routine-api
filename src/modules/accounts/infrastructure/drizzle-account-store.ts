import { eq, sql } from "drizzle-orm";
import type { Database } from "@/shared/database/database.module";
import { AccountStore, type StoredAccount } from "../application/account-store";
import type { Rank } from "../domain/rank";
import { userRanksTable as ranks } from "./tables";

type Row = { id: string; email: string | null; rank: Rank | null; created_at: string; last_seen_at: string | null };

/** Adaptador: los rangos en su tabla y las cuentas en las de Supabase Auth (esquema "auth"), que solo se leen. */
export class DrizzleAccountStore extends AccountStore {
  constructor(private readonly db: Database) {
    super();
  }

  async rankOf(userId: string): Promise<Rank | null> {
    const [row] = await this.db.select({ rank: ranks.rank }).from(ranks).where(eq(ranks.userId, userId));
    return row?.rank ?? null;
  }

  async exists(userId: string): Promise<boolean> {
    const { rows } = await this.db.execute(sql`select 1 from auth.users where id = ${userId}::uuid`);
    return rows.length > 0;
  }

  async setRank(userId: string, rank: Rank): Promise<void> {
    await this.db
      .insert(ranks)
      .values({ userId, rank })
      .onConflictDoUpdate({ target: ranks.userId, set: { rank, updatedAt: new Date() } });
  }

  async all(): Promise<StoredAccount[]> {
    // La sesión se renueva cada hora mientras se usa la app: dice mejor cuándo la abrió que el último inicio de sesión.
    const { rows } = await this.db.execute<Row>(sql`
      select u.id, u.email, r.rank, u.created_at::text as created_at,
        greatest(u.last_sign_in_at, (select max(coalesce(s.refreshed_at at time zone 'utc', s.created_at)) from auth.sessions s where s.user_id = u.id))::text as last_seen_at
      from auth.users u
      left join ${ranks} r on r.user_id = u.id
      order by u.created_at desc`);
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      rank: row.rank,
      createdAt: new Date(row.created_at),
      lastSeenAt: row.last_seen_at === null ? null : new Date(row.last_seen_at),
    }));
  }
}
