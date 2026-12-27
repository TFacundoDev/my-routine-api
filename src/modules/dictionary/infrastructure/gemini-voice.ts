import { Logger } from "@nestjs/common";
import { z } from "zod";
import { fail, ok, type Result } from "@/shared/domain/result";
import { Voice, type VoiceError } from "../application/voice";

const URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const TIMEOUT_MS = 20_000;
const STYLE = "clear and natural American English, at an easy pace for a learner";

const responseSchema = z.object({
  steps: z.array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), data: z.string().optional() })).optional() })),
});

/** Adaptador: la voz de Gemini (texto a audio). Devuelve WAV de 24 kHz. */
export class GeminiVoice extends Voice {
  private readonly logger = new Logger(GeminiVoice.name);

  constructor(
    private readonly config: { apiKey: string | undefined; model: string; voice: string },
    private readonly request: typeof fetch = fetch,
  ) {
    super();
  }

  /** Cualquier falla (también quedarse sin cupo) termina en "unavailable": la app lee con la voz del dispositivo. */
  async say(text: string): Promise<Result<Buffer, VoiceError>> {
    if (!this.config.apiKey) {
      this.logger.warn("Falta GEMINI_API_KEY: no hay voz de IA.");
      return fail("unavailable");
    }
    // Entre "<" y ">" van indicaciones para la voz (<sigh>, <laugh>): acá solo se lee.
    const input = { type: "text", text: text.replace(/[<>]/g, " "), annotations: [{ type: "speech_metadata", style: STYLE }] };
    try {
      const response = await this.request(URL, {
        method: "POST",
        headers: { "x-goog-api-key": this.config.apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          model: this.config.model,
          input: [{ type: "user_input", content: [input] }],
          response_format: { type: "audio", mime_type: "audio/wav" },
          generation_config: { speech_config: [{ voice: this.config.voice }] },
          // Que Google no guarde el pedido.
          store: false,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        this.logger.warn(`La voz de Gemini respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
        return fail("unavailable");
      }
      const { steps } = responseSchema.parse(await response.json());
      const data = steps
        .flatMap((step) => (step.type === "model_output" ? (step.content ?? []) : []))
        .findLast((part) => part.type === "audio")?.data;
      const audio = Buffer.from(data ?? "", "base64");
      if (audio.subarray(0, 4).toString("latin1") !== "RIFF") throw new Error("no vino un archivo WAV");
      return ok(audio);
    } catch (error) {
      this.logger.warn(`No se pudo usar la voz de Gemini: ${error instanceof Error ? error.message : String(error)}`);
      return fail("unavailable");
    }
  }
}
