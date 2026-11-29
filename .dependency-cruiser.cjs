/**
 * Reglas de arquitectura (ADR 0001 y 0002). Fallan en el CI si se rompen.
 * - El dominio no depende de nada fuera de sí mismo (ni NestJS, ni la base, ni otras capas).
 * - La aplicación no conoce la infraestructura ni la capa HTTP.
 * - Un módulo solo usa a otro a través de su index.ts (su API pública).
 */
module.exports = {
  forbidden: [
    {
      name: "dominio-puro",
      severity: "error",
      comment: "El dominio no puede importar otras capas, NestJS ni librerías de infraestructura.",
      from: { path: "^src/(modules/[^/]+|shared)/domain/" },
      to: { path: "(/application/|/infrastructure/|/api/|node_modules/(@nestjs|drizzle-orm|pg|jose|nestjs-))" },
    },
    {
      name: "aplicacion-sin-infraestructura",
      severity: "error",
      comment: "Los casos de uso dependen de puertos, no de adaptadores ni de la capa HTTP.",
      from: { path: "^src/modules/[^/]+/application/" },
      to: { path: "(/infrastructure/|/api/|node_modules/(drizzle-orm|pg|jose))" },
    },
    {
      name: "modulos-por-api-publica",
      severity: "error",
      comment: "Un módulo usa a otro solo a través de su index.ts.",
      from: { path: "^src/modules/([^/]+)/" },
      to: { path: "^src/modules/", pathNot: ["^src/modules/$1/", "^src/modules/[^/]+/index\\.ts$"] },
    },
    {
      name: "sin-ciclos",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\.spec\\.ts$" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
  },
};
