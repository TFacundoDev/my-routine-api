/** Lo que gasta cupo de la IA. word: traducir una palabra o expresión. sentence: traducir o sugerir oraciones. audio: leer en voz alta. */
export type AiUse = "word" | "sentence" | "audio";

/** Cuánto puede pedir por día cada cuenta. Los admin no tienen límite, y lo que ya está guardado no cuenta. */
export const DAILY_LIMITS: Record<AiUse, number> = { word: 6, sentence: 6, audio: 3 };

/** Los audios que da gratis Google por día, entre todos los usuarios (30/12/2026). Se ve en https://ai.dev/rate-limit */
export const FREE_AUDIOS_PER_DAY = 10;

const pacific = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", dateStyle: "short" });

/** El día (AAAA-MM-DD) en que cuenta un pedido. Cambia a la misma hora que el cupo de Google: medianoche del Pacífico. */
export const quotaDay = (now: Date): string => pacific.format(now);
