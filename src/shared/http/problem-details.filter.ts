import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodValidationException } from "nestjs-zod";
import type { ZodError } from "zod";

/** Errores con el formato estándar "problem details" (RFC 9457). */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Array<{ path: string; message: string }>;
}

const TITLES: Record<number, string> = {
  400: "Pedido inválido",
  401: "No autorizado",
  403: "Prohibido",
  404: "No encontrado",
  409: "Conflicto",
  413: "Pedido demasiado grande",
  429: "Demasiados pedidos",
  500: "Error interno",
  503: "No disponible",
};

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const problem: ProblemDetails = {
      type: "about:blank",
      title: TITLES[status] ?? "Error",
      status,
      instance: request.originalUrl,
    };

    if (exception instanceof ZodValidationException) {
      const zodError = exception.getZodError() as ZodError;
      problem.detail = "Los datos enviados no son válidos.";
      problem.errors = zodError.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    } else if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const body: { type?: string; message?: string } = typeof response === "string" ? { message: response } : response;
      problem.type = body.type ?? problem.type;
      problem.detail = body.message ?? exception.message;
    } else {
      // Lo inesperado se registra completo, pero al cliente no se le muestra el detalle interno.
      this.logger.error(exception);
    }

    response.status(status).type("application/problem+json").json(problem);
  }
}
