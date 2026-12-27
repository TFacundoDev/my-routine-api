import { Logger } from "@nestjs/common";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fail, ok } from "@/shared/domain/result";
import { GeminiVoice } from "./gemini-voice";

beforeAll(() => Logger.overrideLogger(false));

const wav = Buffer.from("RIFF1234WAVE");
const reply = (data: string) =>
  new Response(JSON.stringify({ steps: [{ type: "user_input" }, { type: "model_output", content: [{ type: "audio", data }] }] }));

function voiceWith(answer: () => Promise<Response>, apiKey: string | undefined = "clave-de-prueba") {
  const request = vi.fn<typeof fetch>(answer);
  return { request, voice: new GeminiVoice({ apiKey, model: "modelo", voice: "Kore" }, request) };
}

describe("voz de Gemini", () => {
  it("devuelve el audio; la clave va en una cabecera y el texto sin indicaciones para la voz", async () => {
    const { request, voice } = voiceWith(() => Promise.resolve(reply(wav.toString("base64"))));
    expect(await voice.say("hang <laugh> out")).toEqual(ok(wav));
    const [url, init] = request.mock.calls[0]!;
    expect(url).not.toContain("clave-de-prueba");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("clave-de-prueba");
    const body = JSON.parse(init?.body as string);
    expect(body).toMatchObject({ model: "modelo", store: false, generation_config: { speech_config: [{ voice: "Kore" }] } });
    expect(body.input[0].content[0].text).not.toMatch(/[<>]/);
  });

  it("sin cupo, sin red o con otra respuesta, avisa que no está disponible", async () => {
    const cases: Array<() => Promise<Response>> = [
      () => Promise.resolve(new Response("{}", { status: 429 })),
      () => Promise.resolve(new Response("{}")),
      () => Promise.resolve(reply(Buffer.from("otra cosa").toString("base64"))),
      () => Promise.reject(new Error("sin red")),
    ];
    for (const answer of cases) expect(await voiceWith(answer).voice.say("branch")).toEqual(fail("unavailable"));
  });

  it("sin clave configurada ni lo intenta", async () => {
    const request = vi.fn<typeof fetch>();
    expect(await new GeminiVoice({ apiKey: undefined, model: "m", voice: "Kore" }, request).say("branch")).toEqual(fail("unavailable"));
    expect(request).not.toHaveBeenCalled();
  });
});
