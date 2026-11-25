import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { InventarioTable } from "./components/InventarioTable";
import type { InventarioDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function InventarioPage() {
  const inventario = await prisma.inventario.findMany({
    include: { productos: true },
    orderBy: { productos: { nombre: "asc" } },
  });

  const data: InventarioDTO[] = inventario.map((i) => ({
    id_inventario: i.id_inventario,
    id_producto: i.id_producto,
    codigo: i.productos.codigo,
    nombre: i.productos.nombre,
    estado: i.productos.estado,
    stock_actual: i.stock_actual,
    stock_minimo: i.stock_minimo,
    ubicacion: i.ubicacion,
    fecha_actualizacion: i.fecha_actualizacion.toISOString(),
  }));

  return (
    <>
      <PageHeader title="Inventario" subtitle="Actualiza stock y monitorea alertas de stock mínimo" />
      <InventarioTable inventario={data} />
    </>
  );
}