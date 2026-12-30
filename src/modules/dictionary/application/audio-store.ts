/** Puerto: los audios ya generados, compartidos por todos, y cuántos nuevos pidió cada usuario por día. */
export abstract class AudioStore {
  abstract find(text: string): Promise<Buffer | null>;
  abstract save(text: string, audio: Buffer): Promise<void>;
  abstract usedOn(userId: string, day: string): Promise<number>;
  abstract addUse(userId: string, day: string): Promise<void>;
  /** Los que pidieron entre todos ese día. */
  abstract totalUsedOn(day: string): Promise<number>;
  /** Cuántos hay guardados. */
  abstract count(): Promise<number>;
}
