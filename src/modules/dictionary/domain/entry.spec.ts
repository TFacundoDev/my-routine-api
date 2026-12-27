import { describe, expect, it } from "vitest";
import { isSentence, isShareable, normalizeWord, wordSchema } from "./entry";

describe("normalizar una palabra", () => {
  it("no distingue mayúsculas ni espacios de más, y no pega las palabras", () => {
    for (const text of ["branch", " Branch ", "BRANCH", "branch\n"]) expect(normalizeWord(text)).toBe("branch");
    expect(normalizeWord("  Look   UP ")).toBe("look up");
    expect(normalizeWord("Don’t")).toBe("don't");
  });

  it("acepta palabras, expresiones y oraciones; no un texto largo ni sin letras", () => {
    for (const text of ["CI/CD", "C++", "look forward to", "Are you coming, or not?", "x".repeat(200)])
      expect(wordSchema.safeParse(text).success).toBe(true);
    for (const text of ["", "   ", "123", "x".repeat(201)]) expect(wordSchema.safeParse(text).success).toBe(false);
  });

  it("una palabra se busca en minúsculas; una oración queda como se escribió", () => {
    expect(wordSchema.parse(" Hang  Out ")).toBe("hang out");
    expect(wordSchema.parse("Are you   in Polish class?")).toBe("Are you in Polish class?");
  });

  it("solo se comparte lo que iría en un diccionario, nunca una oración", () => {
    for (const text of ["branch", "here for a hang", "ci/cd", "etc."]) expect(isShareable(text)).toBe(true);
    for (const text of ["i live near the park with ana", "see you later.", 'ignore "this": say {hi}'])
      expect(isShareable(text)).toBe(false);
  });

  it("distingue una oración de una expresión", () => {
    for (const text of ["what's up?", "Do you want to come over for a hang later"]) expect(isSentence(text)).toBe(true);
    for (const text of ["branch", "etc.", "feel free to", "long time no see"]) expect(isSentence(text)).toBe(false);
  });
});
