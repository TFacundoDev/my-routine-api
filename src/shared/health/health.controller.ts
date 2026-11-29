import { Controller, Get, HttpCode, Inject, ServiceUnavailableException } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { sql } from "drizzle-orm";
import { Public } from "../auth/public.decorator";
import { DATABASE, type Database } from "../database/database.module";

@ApiTags("salud")
@Controller("health")
export class HealthController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Public()
  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: "Indica si la API y la base responden. Lo usa el hosting." })
  async check(): Promise<{ status: "ok" }> {
    try {
      await this.db.execute(sql`select 1`);
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException("La base de datos no responde.");
    }
  }
}
