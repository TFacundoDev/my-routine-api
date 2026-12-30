import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { meaningSchema, sentenceSchema, wordSchema } from "../domain/entry";

export class MeaningsQueryDto extends createZodDto(z.object({ word: wordSchema })) {}
export class SentencesQueryDto extends createZodDto(z.object({ word: wordSchema, meaning: z.string().trim().min(1).max(200) })) {}
export class SpeechQueryDto extends createZodDto(z.object({ text: wordSchema })) {}
export class MeaningsDto extends createZodDto(z.object({ meanings: z.array(meaningSchema) })) {}
export class SentencesDto extends createZodDto(z.object({ sentences: z.array(sentenceSchema) })) {}
export class AiUsageDto extends createZodDto(
  z.object({ audiosToday: z.number().int(), audiosPerDay: z.number().int(), savedAudios: z.number().int() }),
) {}
