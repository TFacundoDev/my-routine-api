import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Requires } from "@/modules/accounts";
import { GetAiUsage } from "../application/get-ai-usage";
import { AiUsageDto } from "./dictionary.dto";

@ApiTags("diccionario")
@ApiBearerAuth()
@Controller("admin/ai-usage")
export class AiUsageController {
  constructor(private readonly getAiUsage: GetAiUsage) {}

  @Get()
  @Requires("admin")
  @ApiOperation({ summary: "Cuánto del cupo gratis de audios se usó hoy y cuánto hay guardado para todos." })
  @ApiOkResponse({ type: AiUsageDto })
  usage(): Promise<AiUsageDto> {
    return this.getAiUsage.execute();
  }
}
