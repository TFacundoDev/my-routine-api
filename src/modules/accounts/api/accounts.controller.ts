import { Body, ConflictException, Controller, Get, NotFoundException, Param, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUserId } from "@/shared/auth/current-user.decorator";
import { Accounts, type ChangeRankError } from "../application/accounts";
import { AccountParamsDto, AccountsDto, MeDto, RankDto } from "./accounts.dto";
import { Requires } from "./requires";

@ApiTags("cuentas")
@ApiBearerAuth()
@Controller()
export class AccountsController {
  constructor(private readonly accounts: Accounts) {}

  @Get("me")
  @ApiOperation({ summary: "El rango de la cuenta con la que se entró." })
  @ApiOkResponse({ type: MeDto })
  async me(@CurrentUserId() userId: string): Promise<MeDto> {
    return { rank: await this.accounts.rankOf(userId) };
  }

  @Get("admin/accounts")
  @Requires("admin")
  @ApiOperation({ summary: "Todas las cuentas, las más nuevas primero. No incluye nada de lo que anotó cada una." })
  @ApiOkResponse({ type: AccountsDto })
  async list(): Promise<AccountsDto> {
    const accounts = await this.accounts.list();
    return {
      accounts: accounts.map((a) => ({ ...a, createdAt: a.createdAt.toISOString(), lastSeenAt: a.lastSeenAt?.toISOString() ?? null })),
    };
  }

  @Put("admin/accounts/:id/rank")
  @Requires("admin")
  @ApiOperation({ summary: "Cambiar el rango de una cuenta. 409: es la del dueño o la propia." })
  @ApiOkResponse({ type: RankDto })
  async changeRank(@CurrentUserId() actorId: string, @Param() { id }: AccountParamsDto, @Body() { rank }: RankDto): Promise<RankDto> {
    const changed = await this.accounts.changeRank(actorId, id, rank);
    if (!changed.ok) throw errorFor(changed.error);
    return { rank: changed.value };
  }
}

function errorFor(error: ChangeRankError) {
  if (error === "not-found") return new NotFoundException("Esa cuenta no existe.");
  return new ConflictException(error === "owner" ? "El rango del dueño no se cambia." : "No podés cambiar tu propio rango.");
}
