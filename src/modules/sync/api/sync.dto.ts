import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const MAX_BATCH = 500;

const pushSchema = z.object({
  changes: z
    .array(
      z.object({
        type: z.string().min(1).describe('Tipo de registro, por ejemplo "dayLogs"'),
        record: z.record(z.string(), z.unknown()).describe("El registro completo, con id, createdAt, updatedAt y deletedAt"),
      }),
    )
    .max(MAX_BATCH),
});
export class PushChangesDto extends createZodDto(pushSchema) {}

const changeResultSchema = z.object({
  type: z.string(),
  id: z.string().nullable(),
  status: z.enum(["applied", "unchanged", "stale", "superseded", "rejected"]),
  errors: z.array(z.string()).optional(),
});
export class PushResultDto extends createZodDto(z.object({ results: z.array(changeResultSchema) })) {}

const pullQuerySchema = z.object({
  since: z.coerce.number().int().min(0).default(0).describe("Última versión recibida (0 la primera vez)"),
  limit: z.coerce.number().int().min(1).max(MAX_BATCH).default(MAX_BATCH),
});
export class PullQueryDto extends createZodDto(pullQuerySchema) {}

const pullResultSchema = z.object({
  changes: z.array(z.object({ type: z.string(), record: z.record(z.string(), z.unknown()), serverVersion: z.number().int() })),
  cursor: z.number().int(),
  hasMore: z.boolean(),
});
export class PullResultDto extends createZodDto(pullResultSchema) {}
