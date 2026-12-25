import { Inject, Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Request } from "express";
import { SessionVerifier } from "../auth/session-verifier";

/**
 * Límite de pedidos por usuario (RNF-08). Por IP no alcanza: detrás del proxy del hosting todos los
 * pedidos llegan con la misma, y uno que se pasara dejaba sin sincronizar a los demás.
 * Lo que llega sin sesión válida comparte un límite por IP, así no se puede esquivar inventando sesiones.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  @Inject(SessionVerifier) private readonly verifier!: SessionVerifier;

  protected override async getTracker(request: Request): Promise<string> {
    // Este guard corre antes que el de la sesión, así que la valida por su cuenta (es una firma, sin consultas).
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    const session = token ? await this.verifier.verify(token) : null;
    return session?.ok ? `user:${session.value.userId}` : `ip:${request.ip ?? "desconocida"}`;
  }
}
