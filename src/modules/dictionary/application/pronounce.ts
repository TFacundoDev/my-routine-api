import type { Clock } from "@/shared/application/clock";
import { fail, ok, type Result } from "@/shared/domain/result";
import { isShareable } from "../domain/entry";
import { NEW_AUDIOS_PER_DAY, quotaDay } from "../domain/voice-quota";
import type { AudioStore } from "./audio-store";
import type { Voice, VoiceError } from "./voice";

/** Leer un texto con la voz de IA. Solo cuenta para el límite del día lo que hay que generar: lo guardado es gratis. */
export class Pronounce {
  constructor(
    private readonly store: AudioStore,
    private readonly voice: Voice,
    private readonly clock: Clock,
    private readonly unlimitedUsers: readonly string[],
  ) {}

  async execute(userId: string, text: string): Promise<Result<Buffer, VoiceError | "limit">> {
    // Igual que en el diccionario: una oración es de quien la escribió, así que no se guarda para los demás.
    const shared = isShareable(text);
    const known = shared ? await this.store.find(text) : null;
    if (known) return ok(known);

    const day = quotaDay(this.clock.now());
    const limited = !this.unlimitedUsers.includes(userId);
    if (limited && (await this.store.usedOn(userId, day)) >= NEW_AUDIOS_PER_DAY) return fail("limit");

    const audio = await this.voice.say(text);
    if (!audio.ok) return audio;
    if (shared) await this.store.save(text, audio.value);
    if (limited) await this.store.addUse(userId, day);
    return audio;
  }
}
