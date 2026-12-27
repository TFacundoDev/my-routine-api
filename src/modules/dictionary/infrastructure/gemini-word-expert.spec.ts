import { Logger } from "@nestjs/common";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { GeminiWordExpert } from "./gemini-word-expert";

beforeAll(() => Logger.overrideLogger(false));

const reply = (value: unknown, status = 200) =>
  new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof value === "string" ? value : JSON.stringify(value) }] } }] }),
    { status },
  );

function expertWith(answer: () => Promise<Response>, apiKey: string | undefined = "clave-de-prueba") {
  const request = vi.fn<typeof fetch>(answer);
  return { request, expert: new GeminiWordExpert({ apiKey, model: "modelo" }, request) };
}
const meaning = (translation: string) => ({ translation, partOfSpeech: "noun", context: "en Git" });

describe("Gemini", () => {
  it("manda la clave en una cabecera, nunca en la dirección, y pide la forma de la respuesta", async () => {
    const { request, expert } = expertWith(() => Promise.resolve(reply({ meanings: [meaning("rama")] })));
    expect(await expert.meanings("branch")).toEqual(ok([meaning("rama")]));
    const [url, init] = request.mock.calls[0]!;
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/modelo:generateContent");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("clave-de-prueba");
    expect(JSON.parse(init?.body as string).generationConfig.responseFormat.text.schema.required).toEqual(["meanings"]);
  });

  it("deja un significado por renglón, sin comas ni repetidos", async () => {
    const { expert } = expertWith(() =>
      Promise.resolve(reply({ meanings: [meaning("rama, ramal"), meaning("Rama"), meaning("sucursal")] })),
    );
    expect(await expert.meanings("branch")).toEqual(ok([meaning("rama"), meaning("sucursal")]));
  });

  it("de una expresión y de una oración pide la traducción entera, y no la corta en la coma", async () => {
    const ask = async (word: string, translation: string) => {
      const { request, expert } = expertWith(() => Promise.resolve(reply({ meanings: [meaning(translation)] })));
      const answer = await expert.meanings(word);
      return { prompt: JSON.parse(request.mock.calls[0]![1]?.body as string).contents[0].parts[0].text as string, answer };
    };
    const expression = await ask("here for a hang", "acá, para pasar el rato");
    expect(expression.prompt).toContain("COMPLETE expression");
    expect(expression.answer).toEqual(ok([meaning("acá para pasar el rato")]));
    const sentence = await ask("If you can, call me.", "Si podés, llamame.");
    expect(sentence.prompt).toContain("COMPLETE English text");
    expect(sentence.answer).toEqual(ok([meaning("Si podés, llamame.")]));
    expect((await ask("branch", "rama")).prompt).not.toContain("COMPLETE");
  });

  it("si algo sale mal avisa que no está disponible, sin romper la API", async () => {
    const cases: Array<() => Promise<Response>> = [
      () => Promise.resolve(reply({}, 429)),
      () => Promise.resolve(reply("esto no es JSON")),
      () => Promise.resolve(reply({ meanings: [{ translation: "rama" }] })),
      () => Promise.resolve(new Response("{}")),
      () => Promise.reject(new Error("sin red")),
    ];
    for (const answer of cases) expect(await expertWith(answer).expert.meanings("branch")).toEqual(fail("unavailable"));
  });

  it("sin clave configurada ni lo intenta", async () => {
    const request = vi.fn<typeof fetch>();
    expect(await new GeminiWordExpert({ apiKey: undefined, model: "modelo" }, request).sentences("branch", "rama")).toEqual(
      fail("unavailable"),
    );
    expect(request).not.toHaveBeenCalled();
  });
});
