import { fail, ok, type Result } from "@/shared/domain/result";
import { can, DEFAULT_RANK, type Permission, type Rank } from "../domain/rank";
import type { AccountStore, StoredAccount } from "./account-store";

export interface Account extends Omit<StoredAccount, "rank"> {
  rank: Rank;
  /** Dueño de la app: su rango no se cambia desde el panel, así nadie se queda sin entrar. */
  owner: boolean;
}

export type ChangeRankError = "not-found" | "owner" | "self";

/** Casos de uso de las cuentas: qué rango tiene cada una, verlas todas y cambiarlo. */
export class Accounts {
  constructor(
    private readonly store: AccountStore,
    /** Ids de los dueños: son admin siempre, aunque la base esté vacía. */
    private readonly owners: readonly string[],
  ) {}

  async rankOf(userId: string): Promise<Rank> {
    return this.isOwner(userId) ? "admin" : ((await this.store.rankOf(userId)) ?? DEFAULT_RANK);
  }

  async allows(userId: string, permission: Permission): Promise<boolean> {
    return can(await this.rankOf(userId), permission);
  }

  async list(): Promise<Account[]> {
    return (await this.store.all()).map((account) => {
      const owner = this.isOwner(account.id);
      return { ...account, owner, rank: owner ? "admin" : (account.rank ?? DEFAULT_RANK) };
    });
  }

  async changeRank(actorId: string, userId: string, rank: Rank): Promise<Result<Rank, ChangeRankError>> {
    if (this.isOwner(userId)) return fail("owner");
    // Un admin no se saca su propio rango sin querer.
    if (actorId === userId) return fail("self");
    if (!(await this.store.exists(userId))) return fail("not-found");
    await this.store.setRank(userId, rank);
    return ok(rank);
  }

  private isOwner(userId: string): boolean {
    return this.owners.includes(userId);
  }
}
