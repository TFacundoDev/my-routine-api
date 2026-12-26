import { Controller, Get, Query, ServiceUnavailableException } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Result } from "@/shared/domain/result";
import { LookUpWord } from "../application/look-up-word";
import { SuggestSentences } from "../application/suggest-sentences";
import type { ExpertError } from "../application/word-expert";
import { MeaningsDto, MeaningsQueryDto, SentencesDto, SentencesQueryDto } from "./dictionary.dto";

// Límite propio, más bajo que el general: cada palabra nueva gasta del cupo gratis de la IA.
@Throttle({ default: { ttl: 60_000, limit: 30 } })
@ApiTags("diccionario")
@ApiBearerAuth()
@Controller("dictionary")
export class DictionaryController {
  constructor(
    private readonly lookUpWord: LookUpWord,
    private readonly suggestSentences: SuggestSentences,
  ) {}

  @Get("meanings")
  @ApiOperation({ summary: "Significados de una palabra en inglés, con su contexto. Lista vacía: no existe." })
  @ApiOkResponse({ type: MeaningsDto })
  async meanings(@Query() { word }: MeaningsQueryDto): Promise<MeaningsDto> {
    return { meanings: valueOf(await this.lookUpWord.execute(word)) };
  }

  @Get("sentences")
  @ApiOperation({ summary: "Oraciones de ejemplo de una palabra con un significado." })
  @ApiOkResponse({ type: SentencesDto })
  async sentences(@Query() { word, meaning }: SentencesQueryDto): Promise<SentencesDto> {
    return { sentences: valueOf(await this.suggestSentences.execute(word, meaning)) };
  }
}

function valueOf<T>(result: Result<T, ExpertError>): T {
  if (!result.ok) throw new ServiceUnavailableException("El diccionario no está disponible en este momento.");
  return result.value;
}
