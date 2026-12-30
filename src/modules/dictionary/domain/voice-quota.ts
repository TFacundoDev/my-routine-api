/** Audios nuevos por usuario y por día. Google da 10 gratis por día para toda la app: así alcanza para varios. */
export const NEW_AUDIOS_PER_DAY = 3;

const pacific = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", dateStyle: "short" });

/** El día (AAAA-MM-DD) en que cuenta un audio. Cambia a la misma hora que el cupo de Google: medianoche del Pacífico. */
export const quotaDay = (now: Date): string => pacific.format(now);
