/**
 * El rango de una cuenta dice qué puede usar:
 * - admin: todo, sin límites, y administra las cuentas;
 * - plus: también lo que usa IA, con un límite por día;
 * - basic: todo menos lo que usa IA (que gasta un cupo compartido). Es el de una cuenta nueva.
 */
export const RANKS = ["admin", "plus", "basic"] as const;
export type Rank = (typeof RANKS)[number];

export const DEFAULT_RANK: Rank = "basic";

/** Lo que se puede exigir para usar algo. */
export type Permission = "ai" | "admin";

export const can = (rank: Rank, permission: Permission): boolean => rank === "admin" || (permission === "ai" && rank === "plus");
