import { describe, expect, it } from "vitest";
import { can, DEFAULT_RANK, RANKS } from "./rank";

describe("rangos", () => {
  it("la IA es de admin y plus, y administrar es solo de admin", () => {
    expect(RANKS.filter((rank) => can(rank, "ai"))).toEqual(["admin", "plus"]);
    expect(RANKS.filter((rank) => can(rank, "admin"))).toEqual(["admin"]);
  });

  it("una cuenta nueva no gasta IA", () => expect(can(DEFAULT_RANK, "ai")).toBe(false));
});
