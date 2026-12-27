import type { Result } from "@/shared/domain/result";
import type { Meaning, Sentence } from "../domain/entry";

/** No se pudo consultar: sin clave, sin cupo, caído o con una respuesta que no sirve. */
export type ExpertError = "unavailable";

/**
 * Puerto: quien sabe de palabras. Los casos de uso no saben si es Gemini u otro servicio;
 * para cambiarlo se escribe otro adaptador.
 */
export abstract class WordExpert {
  /** Significados más usados, en orden. De una expresión o una oración, siempre del texto entero. Lista vacía: no existe. */
  abstract meanings(word: string): Promise<Result<Meaning[], ExpertError>>;
  /** Oraciones de ejemplo con ese significado. */
  abstract sentences(word: string, meaning: string): Promise<Result<Sentence[], ExpertError>>;
}
