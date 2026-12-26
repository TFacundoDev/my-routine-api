import { Logger } from "@nestjs/common";
import { z } from "zod";
import { fail, ok, type Result } from "@/shared/domain/result";
import { type ExpertError, WordExpert } from "../application/word-expert";
import { type Meaning, meaningSchema, PARTS_OF_SPEECH, type Sentence, sentenceSchema } from "../domain/entry";

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 20_000;

/** La parte de la respuesta de Gemini que se usa: el texto, que adentro trae el JSON pedido. */
const responseSchema = z.object({
  candidates: z
    .array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })) }) }))
    .min(1),
});

const text = (description: string) => ({ type: "string", description });
const list = (name: string, maxItems: number, properties: Record<string, object>) => ({
  type: "object",
  properties: { [name]: { type: "array", maxItems, items: { type: "object", properties, required: Object.keys(properties) } } },
  required: [name],
});

/** Adaptador: consulta a Gemini, la IA de Google. Lo que devuelve se valida antes de usarlo. */
export class GeminiWordExpert extends WordExpert {
  private readonly logger = new Logger(GeminiWordExpert.name);

  constructor(
    private readonly config: { apiKey: string | undefined; model: string },
    private readonly request: typeof fetch = fetch,
  ) {
    super();
  }

  async meanings(word: string): Promise<Result<Meaning[], ExpertError>> {
    const answer = await this.ask(
      [
        "You write an English to Spanish dictionary for a Latin American student who is also a software developer.",
        `Give the most common meanings of this English word or phrase: ${JSON.stringify(word)}.`,
        "Up to 4, the most used first, without near-duplicates. Include the programming meaning if there is one.",
        "If it isn't a real English word or phrase, return an empty list.",
      ].join("\n"),
      list("meanings", 4, {
        translation: text("Spanish translation: one word or a very short phrase, lowercase, no commas"),
        partOfSpeech: { type: "string", enum: PARTS_OF_SPEECH },
        context: text("In Spanish, under 12 words: when it is used with this meaning"),
      }),
      z.object({ meanings: z.array(meaningSchema) }),
    );
    if (!answer.ok) return answer;
    // La app junta varios significados separándolos con comas, así que cada uno va sin comas ni repetidos.
    const seen = new Set<string>();
    const clean = answer.value.meanings.flatMap((m) => {
      const translation = (m.translation.split(",")[0] ?? "").trim();
      const key = translation.toLowerCase();
      if (!key || seen.has(key)) return [];
      seen.add(key);
      return [{ ...m, translation }];
    });
    return ok(clean);
  }

  async sentences(word: string, meaning: string): Promise<Result<Sentence[], ExpertError>> {
    const answer = await this.ask(
      [
        "You help a Latin American software developer learn English.",
        `Write 3 example sentences with ${JSON.stringify(word)}, used with the meaning ${JSON.stringify(meaning)} (Spanish).`,
        "Natural, everyday or work English, under 15 words, each one in a different situation.",
      ].join("\n"),
      list("sentences", 3, { text: text("The sentence in English"), translation: text("The sentence in Spanish") }),
      z.object({ sentences: z.array(sentenceSchema).min(1) }),
    );
    return answer.ok ? ok(answer.value.sentences) : answer;
  }

  /** Un pedido con la forma exacta de la respuesta. Cualquier falla termina en "unavailable" y queda en los logs. */
  private async ask<T>(prompt: string, schema: object, shape: z.ZodType<T>): Promise<Result<T, ExpertError>> {
    if (!this.config.apiKey) {
      this.logger.warn("Falta GEMINI_API_KEY: no se pueden buscar significados.");
      return fail("unavailable");
    }
    try {
      const response = await this.request(`${BASE_URL}/${this.config.model}:generateContent`, {
        method: "POST",
        // La clave va en una cabecera y no en la dirección, para que no aparezca en ningún log.
        headers: { "x-goog-api-key": this.config.apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } } },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        this.logger.warn(`Gemini respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
        return fail("unavailable");
      }
      const { candidates } = responseSchema.parse(await response.json());
      const json = candidates[0]?.content.parts.map((part) => (part.thought ? "" : (part.text ?? ""))).join("");
      return ok(shape.parse(JSON.parse(json ?? "")));
    } catch (error) {
      this.logger.warn(`No se pudo usar la respuesta de Gemini: ${error instanceof Error ? error.message : String(error)}`);
      return fail("unavailable");
    }
  }
}
