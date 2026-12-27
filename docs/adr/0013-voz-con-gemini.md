# 0013. Voz de Gemini en el juego, con límite por usuario

- **Estado:** aceptada
- **Fecha:** 2026-12-27

## Contexto

La app lee palabras y oraciones con la voz que trae cada dispositivo, que en algunos suena mal. Una voz de IA suena natural, pero tiene que ser gratis ([0007](0007-herramientas-gratuitas.md)).

El plan gratis de Gemini tiene un cupo chico de audios, por minuto y por día. Es **uno solo para todo el proyecto**, no uno por usuario, y Google no publica el número: se ve en [AI Studio](https://ai.dev/rate-limit). Un juego de 10 tarjetas puede pedir 20 audios.

## Decisión

- La voz de IA se usa solo en el juego de palabras. En el resto de la app lee el dispositivo.
- El audio de cada palabra o expresión se guarda en la base y sirve para todos: se genera una sola vez.
- Las oraciones no se guardan en la base, por lo mismo que en el [0012](0012-diccionario-con-gemini.md). Las guarda el navegador de quien las pidió.
- Cada usuario puede generar 20 audios nuevos por día: los de un juego. Lo ya guardado no cuenta.
- `VOICE_UNLIMITED_USERS` tiene los usuarios sin ese límite.
- Pasado el límite, sin cupo o si Gemini falla, la API responde 429 o 503 y la app lee con la voz del dispositivo.

## Consecuencias

- El límite por usuario reparte el cupo, pero no lo agranda: entre varios se puede terminar igual, y ese día se escucha la voz del dispositivo.
- Cada audio ocupa unos 50 KB: en los 500 MB gratis de Supabase entran miles de palabras.
- En el plan gratis, Google puede usar los textos para mejorar sus productos.
