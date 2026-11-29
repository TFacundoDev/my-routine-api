import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC = "isPublic";

/** Marca un endpoint que no necesita sesión (por ejemplo, el de salud). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
