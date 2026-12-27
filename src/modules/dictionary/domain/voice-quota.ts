/** Audios nuevos por usuario y por día: los de un juego de 10 tarjetas, cada una con su palabra y su oración. */
export const NEW_AUDIOS_PER_DAY = 20;

const pacific = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", dateStyle: "short" });

/** El día (AAAA-MM-DD) en que cuenta un audio. Cambia a la misma hora que el cupo de Google: medianoche del Pacífico. */
export const quotaDay = (now: Date): string => pacific.format(now);
