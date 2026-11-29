/** Puerto para la hora actual: los tests controlan qué hora es. */
export abstract class Clock {
  abstract now(): Date;
}
