import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { RANKS } from "../domain/rank";

const rank = z.enum(RANKS);

export class MeDto extends createZodDto(z.object({ rank })) {}
export class RankDto extends createZodDto(z.object({ rank })) {}
export class AccountParamsDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class AccountsDto extends createZodDto(
  z.object({
    accounts: z.array(
      z.object({
        id: z.uuid(),
        email: z.string().nullable(),
        rank,
        owner: z.boolean(),
        createdAt: z.iso.datetime(),
        lastSeenAt: z.iso.datetime().nullable(),
      }),
    ),
  }),
) {}
