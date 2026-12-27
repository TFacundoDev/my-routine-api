import { z } from "zod";

export const PARTS_OF_SPEECH = ["noun", "verb", "adjective", "adverb", "phrase", "other"] as const;

/** Un significado de una palabra: cómo se dice, qué es y en qué contexto se usa. */
export const meaningSchema = z.object({
  translation: z.string().min(1).max(400),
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

/** Los espacios del medio se reducen a uno, no se borran: "look up" son dos palabras. */
const tidy = (text: string) => text.normalize("NFKC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').trim().replace(/\s+/g, " ");

/** La forma única de una palabra para buscarla: "  Branch " y "branch" son la misma. */
export const normalizeWord = (text: string): string => tidy(text).toLowerCase();

const wordsIn = (text: string) => text.split(" ").length;

const MAX_SHARED = { length: 60, words: 6 };

/**
 * Una palabra o una expresión corta: lo que tiene un diccionario. Se guarda para todos los usuarios.
 * Una oración no: la escribió una persona, puede contar algo suyo, y con sus símbolos se le podrían
 * dar instrucciones a la IA que después verían los demás.
 */
export function isShareable(text: string): boolean {
  return (
    text.length <= MAX_SHARED.length &&
    wordsIn(text) <= MAX_SHARED.words &&
    /^[\p{L}\p{M}\p{N}' .\-/+#&]+$/u.test(text) &&
    !isSentence(text)
  );
}

/** Una oración entera: es larga, o son varias palabras que terminan en un signo. */
export const isSentence = (text: string): boolean => wordsIn(text) > MAX_SHARED.words || (wordsIn(text) > 1 && /[.?!…]["')]*$/.test(text));

/** Lo que se puede traducir: una palabra, una expresión o una oración. En las oraciones se respetan las mayúsculas. */
export const wordSchema = z
  .string()
  .max(400)
  .transform((text) => {
    const word = normalizeWord(text);
    return isShareable(word) ? word : tidy(text);
  })
  .refine((text) => /\p{L}/u.test(text), "Tiene que tener alguna letra.")
  .refine((text) => text.length <= 200, "Hasta 200 caracteres.");
