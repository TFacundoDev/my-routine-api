# 0012. Diccionario con Gemini y lo consultado guardado para todos

- **Estado:** aceptada
- **Fecha:** 2026-12-26

## Contexto

Al anotar una palabra en inglés, la app tiene que ofrecer sus significados con el contexto de cada uno y, si se pide, una oración de ejemplo. Tiene que ser gratis ([0007](0007-herramientas-gratuitas.md)).

- La API de Google Translate devuelve una sola traducción, sin contexto ni ejemplos.
- El diccionario de Azure Translator da varias traducciones, pero no dice cuándo se usa cada una.
- Gemini resuelve las dos cosas en un servicio, tiene plan gratis y acepta la forma exacta de la respuesta.

## Decisión

- El módulo `dictionary` depende de dos puertos: `WordExpert` (quién sabe de palabras, hoy Gemini) y `DictionaryStore` (lo guardado, en PostgreSQL). Para cambiar de servicio se escribe otro adaptador ([0002](0002-capas-con-puertos-y-adaptadores.md)).
- La app nunca habla con Gemini: la clave está solo en la API.
- Las respuestas se guardan por palabra **normalizada** (sin distinguir mayúsculas ni espacios de más) y sirven para todos los usuarios.
- Solo se comparte lo que respondió Gemini. Lo que escribe cada persona queda en su cuenta, y las oraciones pedidas con un significado propio no se guardan.
- También se traducen expresiones y oraciones enteras, de hasta 200 caracteres. Una oración (más de 6 palabras, o varias que terminan en un signo) no se guarda: la escribió una persona y puede contar algo suyo.
- No se guardan los errores ni las palabras que no existen.
- Lo que devuelve se valida con Zod. Cualquier falla termina en un 503 y la app sigue funcionando.
- El modelo se elige con `GEMINI_MODEL`: Google los renueva seguido.

## Consecuencias

- En el plan gratis, Google puede usar lo que se le manda para mejorar sus productos. Viajan el texto a traducir y el significado, sin decir de quién son.
- Hay un cupo diario. Al guardar lo consultado, cada palabra lo gasta una sola vez.
- Una respuesta equivocada queda guardada: se corrige borrando esa fila de `dictionary_entries`.
