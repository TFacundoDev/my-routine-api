import { ok, type Result } from "@/shared/domain/result";
import { isShareable } from "../domain/entry";
import type { AiQuota } from "./ai-quota";
import type { AudioStore } from "./audio-store";
import type { Voice, VoiceError } from "./voice";

/** Leer un texto con la voz de IA. Solo cuenta para el límite del día lo que hay que generar: lo guardado es gratis. */
export class Pronounce {
  constructor(
    private readonly store: AudioStore,
    private readonly voice: Voice,
    private readonly quota: AiQuota,
  ) {}

  async execute(userId: string, text: string): Promise<Result<Buffer, VoiceError | "limit">> {
    // Igual que en el diccionario: una oración es de quien la escribió, así que no se guarda para los demás.
    const shared = isShareable(text);
    const known = shared ? await this.store.find(text) : null;
    if (known) return ok(known);

    const audio = await this.quota.spend(userId, "audio", () => this.voice.say(text));
    if (shared && audio.ok) await this.store.save(text, audio.value);
    return audio;
  }
}
