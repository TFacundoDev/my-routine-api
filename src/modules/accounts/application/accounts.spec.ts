import { beforeEach, describe, expect, it } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import type { Rank } from "../domain/rank";
import { AccountStore } from "./account-store";
import { Accounts } from "./accounts";

class MemoryAccountStore extends AccountStore {
  ranks = new Map<string, Rank>();
  users = ["facu", "ana", "beto"];
  rankOf = (id: string) => Promise.resolve(this.ranks.get(id) ?? null);
  exists = (id: string) => Promise.resolve(this.users.includes(id));
  setRank = (id: string, rank: Rank) => Promise.resolve(void this.ranks.set(id, rank));
  all = () =>
    Promise.resolve(
      this.users.map((id) => ({ id, email: `${id}@x.com`, rank: this.ranks.get(id) ?? null, createdAt: new Date(0), lastSeenAt: null })),
    );
}

let store: MemoryAccountStore;
let accounts: Accounts;
beforeEach(() => {
  store = new MemoryAccountStore();
  accounts = new Accounts(store, ["facu"]);
});

describe("cuentas y rangos", () => {
  it("el dueño es admin sin nada guardado, y una cuenta nueva es básica", async () => {
    expect((await accounts.list()).map(({ id, rank, owner }) => [id, rank, owner])).toEqual([
      ["facu", "admin", true],
      ["ana", "basic", false],
      ["beto", "basic", false],
    ]);
    expect(await accounts.allows("facu", "admin")).toBe(true);
    expect(await accounts.allows("ana", "ai")).toBe(false);
  });

  it("cambiar el rango cambia lo que puede usar", async () => {
    expect(await accounts.changeRank("facu", "ana", "plus")).toEqual(ok("plus"));
    expect(await accounts.allows("ana", "ai")).toBe(true);
    expect(await accounts.allows("ana", "admin")).toBe(false);
  });

  it("no se cambia el del dueño, el propio ni el de una cuenta que no existe", async () => {
    await accounts.changeRank("facu", "ana", "admin");
    expect(await accounts.changeRank("ana", "facu", "basic")).toEqual(fail("owner"));
    expect(await accounts.changeRank("ana", "ana", "basic")).toEqual(fail("self"));
    expect(await accounts.changeRank("ana", "nadie", "plus")).toEqual(fail("not-found"));
    expect(await accounts.rankOf("ana")).toBe("admin");
  });
});
