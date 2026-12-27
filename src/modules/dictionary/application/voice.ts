import type { Result } from "@/shared/domain/result";

export type VoiceError = "unavailable";

/** Puerto: quien lee un texto en inglés en voz alta. Devuelve un archivo WAV. */
export abstract class Voice {
  abstract say(text: string): Promise<Result<Buffer, VoiceError>>;
}
