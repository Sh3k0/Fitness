/**
 * Acceso a datos de los pesajes.
 *
 * Existe para que la API (`/api/weighins`) y las Server Actions del formulario
 * escriban por el mismo sitio. Con dos caminos de escritura, la comprobación de
 * propiedad acaba divergiendo, y ese es exactamente el fallo que no queremos.
 *
 * Todas las funciones reciben el `userId` de la sesión y lo meten en el `where`.
 */
import { prisma } from "./prisma";
import type { WeighInInput } from "./validation";

export function listarPesajes(userId: string) {
  return prisma.weighIn.findMany({
    where: { userId },
    orderBy: { date: "desc" },
  });
}

export function buscarPesaje(userId: string, id: string) {
  return prisma.weighIn.findFirst({ where: { id, userId } });
}

export function crearPesaje(userId: string, datos: WeighInInput) {
  return prisma.weighIn.create({ data: { ...datos, userId } });
}

/** Devuelve `false` si el pesaje no existe o no es de este usuario. */
export async function actualizarPesaje(
  userId: string,
  id: string,
  datos: Partial<WeighInInput>,
) {
  // updateMany permite filtrar por userId dentro de la propia consulta;
  // `update` exigiría un where único y dejaría la propiedad sin comprobar.
  const { count } = await prisma.weighIn.updateMany({
    where: { id, userId },
    data: datos,
  });
  return count > 0;
}

/** Devuelve `false` si el pesaje no existe o no es de este usuario. */
export async function borrarPesaje(userId: string, id: string) {
  const { count } = await prisma.weighIn.deleteMany({ where: { id, userId } });
  return count > 0;
}
