import type { Clock } from "@/shared/application/clock";
import { FREE_AUDIOS_PER_DAY, quotaDay } from "../domain/voice-quota";
import type { AudioStore } from "./audio-store";

export interface AiUsage {
  audiosToday: number;
  audiosPerDay: number;
  savedAudios: number;
}

/** Cuánto se usó hoy la voz de IA entre todos, para el panel. */
export class GetAiUsage {
  constructor(
    private readonly store: AudioStore,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<AiUsage> {
    const [audiosToday, savedAudios] = await Promise.all([this.store.totalUsedOn(quotaDay(this.clock.now())), this.store.count()]);
    return { audiosToday, audiosPerDay: FREE_AUDIOS_PER_DAY, savedAudios };
  }
}
