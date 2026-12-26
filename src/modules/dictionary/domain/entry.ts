import { z } from "zod";

export const PARTS_OF_SPEECH = ["noun", "verb", "adjective", "adverb", "phrase", "other"] as const;

/** Un significado de una palabra: cómo se dice, qué es y en qué contexto se usa. */
export const meaningSchema = z.object({
  translation: z.string().min(1).max(60),
  partOfSpeech: z.enum(PARTS_OF_SPEECH),
  context: z.string().min(1).max(160),
});
export type Meaning = z.infer<typeof meaningSchema>;

/** Una oración de ejemplo en inglés, con su traducción. */
export const sentenceSchema = z.object({
  text: z.string().min(1).max(240),
  translation: z.string().min(1).max(240),
});
export type Sentence = z.infer<typeof sentenceSchema>;

/**
 * La forma única de una palabra para buscarla: "  Branch " y "branch" son la misma.
 * Los espacios del medio se reducen a uno, no se borran: "look up" son dos palabras.
 */
export function normalizeWord(text: string): string {
  return text.normalize("NFKC").replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
}

const MAX_WORD = 60;
const MAX_PARTS = 6;

/**
 * Palabra o frase corta, ya normalizada. Lo guardado es de todos los usuarios, así que no se acepta
 * cualquier texto: ni párrafos ni símbolos con los que se le podrían dar instrucciones a la IA.
 */
export const wordSchema = z
  .string()
  .max(200)
  .transform(normalizeWord)
  .refine(
    (word) => word.length > 0 && word.length <= MAX_WORD && word.split(" ").length <= MAX_PARTS,
    "Tiene que ser una palabra o una frase corta.",
  )
  .refine(
    (word) => /^[\p{L}\p{M}\p{N}' .\-/+#&]+$/u.test(word) && /\p{L}/u.test(word),
    "Solo puede tener letras, números y signos simples.",
  );
