import { HttpException, HttpStatus } from "@nestjs/common";

/** Ya usó lo que le toca hoy. El `type` la distingue de "demasiados pedidos por minuto", que también es 429. */
export class DailyLimitException extends HttpException {
  constructor() {
    super({ type: "daily-limit", message: "Ya usaste lo que incluye tu rango por hoy." }, HttpStatus.TOO_MANY_REQUESTS);
  }
}
