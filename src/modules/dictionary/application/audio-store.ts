/** Puerto: los audios ya generados, compartidos por todos. */
export abstract class AudioStore {
  abstract find(text: string): Promise<Buffer | null>;
  abstract save(text: string, audio: Buffer): Promise<void>;
  /** Cuántos hay guardados. */
  abstract count(): Promise<number>;
}
