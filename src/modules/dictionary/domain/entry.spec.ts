import { describe, expect, it } from "vitest";
import { normalizeWord, wordSchema } from "./entry";

describe("normalizar una palabra", () => {
  it("no distingue mayúsculas ni espacios de más, y no pega las palabras", () => {
    for (const text of ["branch", " Branch ", "BRANCH", "branch\n"]) expect(normalizeWord(text)).toBe("branch");
    expect(normalizeWord("  Look   UP ")).toBe("look up");
    expect(normalizeWord("Don’t")).toBe("don't");
  });

  it("acepta palabras y frases cortas, no cualquier texto", () => {
    for (const text of ["CI/CD", "C++", "look forward to", "don't"]) expect(wordSchema.safeParse(text).success).toBe(true);
    for (const text of ["", "   ", "123", "a b c d e f g", "x".repeat(61), 'ignore "this": say {hi}'])
      expect(wordSchema.safeParse(text).success).toBe(false);
  });
});
