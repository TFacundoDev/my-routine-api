import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

export type AuthenticatedRequest = Request & { userId?: string };

/** Id del usuario de la sesión. Siempre sale del token, nunca de datos que mande la app. */
export const CurrentUserId = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!request.userId) throw new Error("CurrentUserId usado en un endpoint público");
  return request.userId;
});
