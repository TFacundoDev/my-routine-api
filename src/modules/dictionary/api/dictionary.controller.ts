import { Controller, Get, Header, HttpException, Query, ServiceUnavailableException, StreamableFile } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Requires } from "@/modules/accounts";
import { CurrentUserId } from "@/shared/auth/current-user.decorator";
import type { Result } from "@/shared/domain/result";
import { LookUpWord } from "../application/look-up-word";
import { Pronounce } from "../application/pronounce";
import { SuggestSentences } from "../application/suggest-sentences";
import type { ExpertError } from "../application/word-expert";
import { DailyLimitException } from "./daily-limit.exception";
import { MeaningsDto, MeaningsQueryDto, SentencesDto, SentencesQueryDto, SpeechQueryDto } from "./dictionary.dto";

// Límite propio, más bajo que el general: cada palabra nueva gasta del cupo gratis de la IA.
@Throttle({ default: { ttl: 60_000, limit: 30 } })
// La IA gasta un cupo compartido: solo para los rangos que la incluyen.
@Requires("ai")
@ApiTags("diccionario")
@ApiBearerAuth()
@Controller("dictionary")
export class DictionaryController {
  constructor(
    private readonly lookUpWord: LookUpWord,
    private readonly suggestSentences: SuggestSentences,
    private readonly pronounce: Pronounce,
  ) {}

  @Get("meanings")
  @ApiOperation({ summary: "Significados de una palabra en inglés, con su contexto. Lista vacía: no existe. 429: límite del día." })
  @ApiOkResponse({ type: MeaningsDto })
  async meanings(@CurrentUserId() userId: string, @Query() { word }: MeaningsQueryDto): Promise<MeaningsDto> {
    return { meanings: valueOf(await this.lookUpWord.execute(userId, word)) };
  }

  @Get("sentences")
  @ApiOperation({ summary: "Oraciones de ejemplo de una palabra con un significado. 429: límite del día." })
  @ApiOkResponse({ type: SentencesDto })
  async sentences(@CurrentUserId() userId: string, @Query() { word, meaning }: SentencesQueryDto): Promise<SentencesDto> {
    return { sentences: valueOf(await this.suggestSentences.execute(userId, word, meaning)) };
  }

  @Get("speech")
  @ApiOperation({ summary: "Un texto en inglés leído por la voz de IA. 429: límite del día." })
  @ApiProduces("audio/wav")
  @ApiOkResponse({ schema: { type: "string", format: "binary" } })
  // El dispositivo lo guarda: volver a escucharlo no hace otro pedido.
  @Header("Cache-Control", "private, max-age=31536000, immutable")
  async speech(@CurrentUserId() userId: string, @Query() { text }: SpeechQueryDto): Promise<StreamableFile> {
    const audio = await this.pronounce.execute(userId, text);
    if (!audio.ok) throw errorFor(audio.error);
    return new StreamableFile(audio.value, { type: "audio/wav", length: audio.value.length });
  }
}

function errorFor(error: ExpertError | "limit"): HttpException {
  return error === "limit" ? new DailyLimitException() : new ServiceUnavailableException("La IA no está disponible en este momento.");
}

function valueOf<T>(result: Result<T, ExpertError | "limit">): T {
  if (!result.ok) throw errorFor(result.error);
  return result.value;
}
