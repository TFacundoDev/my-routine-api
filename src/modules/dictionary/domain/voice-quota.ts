/** Lo que da gratis Google por día, entre todos los usuarios (30/12/2026). Se ve en https://ai.dev/rate-limit */
export const FREE_AUDIOS_PER_DAY = 10;

/** Audios nuevos por usuario y por día: así los de todos alcanzan para varios. Los admin no tienen este límite. */
export const NEW_AUDIOS_PER_DAY = 3;

const pacific = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", dateStyle: "short" });

/** El día (AAAA-MM-DD) en que cuenta un audio. Cambia a la misma hora que el cupo de Google: medianoche del Pacífico. */
export const quotaDay = (now: Date): string => pacific.format(now);
