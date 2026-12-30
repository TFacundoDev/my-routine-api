import {
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UseGuards,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ApiForbiddenResponse } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "@/shared/auth/current-user.decorator";
import { Accounts } from "../application/accounts";
import type { Permission } from "../domain/rank";

const PERMISSION = "permission";

@Injectable()
export class RankGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accounts: Accounts,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<Permission>(PERMISSION, [context.getHandler(), context.getClass()]);
    const { userId } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (userId && (await this.accounts.allows(userId, permission))) return true;
    throw new ForbiddenException("Tu rango no permite usar esto.");
  }
}

/** Solo pueden usarlo las cuentas con ese permiso. El módulo que lo usa importa AccountsModule. */
export const Requires = (permission: Permission) =>
  applyDecorators(
    SetMetadata(PERMISSION, permission),
    UseGuards(RankGuard),
    ApiForbiddenResponse({ description: "El rango de la cuenta no lo permite." }),
  );
