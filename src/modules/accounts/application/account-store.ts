import type { Rank } from "../domain/rank";

export interface StoredAccount {
  id: string;
  email: string | null;
  /** null: nunca se le cambió, tiene el de una cuenta nueva. */
  rank: Rank | null;
  createdAt: Date;
  /** La última vez que abrió la app con esta cuenta. null: todavía no entró. */
  lastSeenAt: Date | null;
}

/** Puerto: las cuentas registradas y el rango de cada una. */
export abstract class AccountStore {
  abstract rankOf(userId: string): Promise<Rank | null>;
  abstract exists(userId: string): Promise<boolean>;
  abstract setRank(userId: string, rank: Rank): Promise<void>;
  /** Las más nuevas primero. */
  abstract all(): Promise<StoredAccount[]>;
}
