import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUserId } from "@/shared/auth/current-user.decorator";
import { PullChanges } from "../application/pull-changes";
import { PushChanges } from "../application/push-changes";
import { PullQueryDto, PullResultDto, PushChangesDto, PushResultDto } from "./sync.dto";

@ApiTags("sincronización")
@ApiBearerAuth()
@Controller("sync")
export class SyncController {
  constructor(
    private readonly pushChanges: PushChanges,
    private readonly pullChanges: PullChanges,
  ) {}

  @Post("push")
  @HttpCode(200)
  @ApiOperation({ summary: "Recibe un lote de cambios del dispositivo y devuelve qué pasó con cada uno." })
  @ApiOkResponse({ type: PushResultDto })
  async push(@CurrentUserId() userId: string, @Body() body: PushChangesDto): Promise<PushResultDto> {
    return { results: await this.pushChanges.execute(userId, body.changes) };
  }

  @Get("pull")
  @ApiOperation({ summary: "Entrega los cambios con versión mayor a `since`, en orden." })
  @ApiOkResponse({ type: PullResultDto })
  pull(@CurrentUserId() userId: string, @Query() query: PullQueryDto): Promise<PullResultDto> {
    return this.pullChanges.execute(userId, query.since, query.limit);
  }
}
