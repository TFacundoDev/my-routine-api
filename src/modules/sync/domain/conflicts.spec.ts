import { describe, expect, it } from "vitest";
import { decideWrite, naturalKeyWinner, supersede } from "./conflicts";

const t = (iso: string) => new Date(iso);

describe("conflictos de sincronización", () => {
  it("guarda lo nuevo, ignora lo repetido y descarta lo viejo", () => {
    expect(decideWrite(t("2026-11-30T10:00:00Z"), null)).toBe("apply");
    expect(decideWrite(t("2026-11-30T10:00:01Z"), t("2026-11-30T10:00:00Z"))).toBe("apply");
    expect(decideWrite(t("2026-11-30T10:00:00Z"), t("2026-11-30T10:00:00Z"))).toBe("unchanged");
    expect(decideWrite(t("2026-11-30T09:59:59Z"), t("2026-11-30T10:00:00Z"))).toBe("stale");
  });

  it("con la misma clave natural queda el más reciente, y en un empate el que ya estaba", () => {
    expect(naturalKeyWinner(t("2026-11-30T11:00:00Z"), t("2026-11-30T10:00:00Z"))).toBe("incoming");
    expect(naturalKeyWinner(t("2026-11-30T10:00:00Z"), t("2026-11-30T10:00:00Z"))).toBe("existing");
  });

  it("el que pierde queda borrado con fecha actual", () => {
    const now = t("2026-11-30T12:00:00Z");
    expect(supersede({ updatedAt: "2026-11-30T10:00:00.000Z", deletedAt: null, date: "2026-11-30" }, now)).toEqual({
      updatedAt: "2026-11-30T12:00:00.000Z",
      deletedAt: "2026-11-30T12:00:00.000Z",
      date: "2026-11-30",
    });
  });
});
