import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

/** Registro de un día (RF-21): uno por fecha. */
export const dayLogRecordSchema = baseRecordSchema
  .extend({
    date: schemas.isoDate,
    doneBlockIds: z.array(z.string()),
    skippedBlockIds: z.array(z.string()).default([]),
    runKm: z.number().min(0).nullable().default(null),
    // replaces: id del bloque del horario que este reemplaza solo ese día.
    extraBlocks: z.array(
      z
        .object({
          id: z.string().min(1),
          time: schemas.time,
          end: schemas.time.optional(),
          title: z.string().min(1),
          replaces: z.string().min(1).optional(),
        })
        .loose(),
    ),
    summary: z.object({ done: z.number().int().min(0), total: z.number().int().min(0), ranKm: z.number().min(0) }).nullable(),
    // Cuándo cambió cada campo, para combinar versiones de distintos dispositivos.
    fieldsUpdatedAt: z.record(z.string(), z.iso.datetime({ offset: true })).optional(),
  })
  .loose();
