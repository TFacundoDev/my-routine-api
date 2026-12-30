import { z } from "zod";

/** Varios valores separados por coma. */
const list = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** Variables de entorno de la API. Se validan al arrancar: si falta algo, la API no levanta. */
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  /** URL del proyecto de Supabase, por ejemplo https://abcd.supabase.co */
  SUPABASE_URL: z.url(),
  /** Solo para proyectos con clave simétrica (HS256). Si no está, se usan las claves públicas (JWKS). */
  // Un valor vacío (por ejemplo, el campo en blanco en el panel de Render) cuenta como "no está".
  SUPABASE_JWT_SECRET: z.preprocess((value) => (value === "" ? undefined : value), z.string().min(32).optional()),
  /** Clave de Gemini (Google AI Studio) para el diccionario. Sin ella la API funciona igual, sin significados automáticos. */
  GEMINI_API_KEY: z.preprocess((value) => (value === "" ? undefined : value), z.string().min(1).optional()),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  /** Voz de IA del juego de palabras. Usa la misma clave. */
  GEMINI_VOICE_MODEL: z.string().min(1).default("gemini-3.8-flash-tts"),
  GEMINI_VOICE: z.string().min(1).default("Kore"),
  /** Ids de los dueños de la app, separados por coma: siempre son admin. */
  OWNER_USERS: list,
  CORS_ORIGINS: list,
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  // Antes se llamaba VOICE_UNLIMITED_USERS: si está cargada solo esa, sigue valiendo.
  const parsed = envSchema.safeParse({ ...source, OWNER_USERS: source.OWNER_USERS || source.VOICE_UNLIMITED_USERS });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Configuración inválida: ${issues}`);
  }
  return parsed.data;
}
