import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedRequest } from "./current-user.decorator";
import { IS_PUBLIC } from "./public.decorator";
import { SessionVerifier } from "./session-verifier";

const MESSAGES = {
  missing: "Falta la sesión.",
  invalid: "La sesión no es válida.",
  expired: "La sesión venció.",
} as const;

/** Guard global: todo endpoint necesita una sesión válida salvo los marcados con @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: SessionVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) throw new UnauthorizedException(MESSAGES.missing);

    const result = await this.verifier.verify(token);
    if (!result.ok) throw new UnauthorizedException(MESSAGES[result.error]);
    request.userId = result.value.userId;
    return true;
  }
}
