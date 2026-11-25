import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { CategoriasTable } from "./components/CategoriasTable";
import type { CategoriaDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function CategoriasPage() {
  const categorias = await prisma.categorias.findMany({
    include: { _count: { select: { productos: true } } },
    orderBy: { nombre: "asc" },
  });

  const data: CategoriaDTO[] = categorias.map((c) => ({
    id_categoria: c.id_categoria,
    nombre: c.nombre,
    descripcion: c.descripcion,
    estado: c.estado,
    productos: c._count.productos,
  }));

  return (
    <>
      <PageHeader title="Categorías" subtitle="Clasifica los productos del catálogo" />
      <CategoriasTable categorias={data} />
    </>
  );
}