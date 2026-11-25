import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { ProductosTable } from "./components/ProductosTable";
import type { ProductoDTO, CategoriaDTO, ProveedorDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function ProductosPage() {
  const [productos, categorias, proveedores] = await Promise.all([
    prisma.productos.findMany({
      include: { categorias: true, proveedores: true, inventario: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.categorias.findMany({ orderBy: { nombre: "asc" } }),
    prisma.proveedores.findMany({ orderBy: { razon_social: "asc" } }),
  ]);

  const data: ProductoDTO[] = productos.map((p) => ({
    id_producto: p.id_producto,
    codigo: p.codigo,
    nombre: p.nombre,
    descripcion: p.descripcion,
    unidad_medida: p.unidad_medida,
    precio_compra: Number(p.precio_compra),
    precio_venta: Number(p.precio_venta),
    stock_minimo: p.stock_minimo,
    estado: p.estado,
    fecha_registro: p.fecha_registro.toISOString(),
    categoria: { id_categoria: p.categorias.id_categoria, nombre: p.categorias.nombre, estado: p.categorias.estado },
    proveedor: { id_proveedor: p.proveedores.id_proveedor, razon_social: p.proveedores.razon_social, estado: p.proveedores.estado },
    inventario: p.inventario
      ? {
          id_inventario: p.inventario.id_inventario,
          stock_actual: p.inventario.stock_actual,
          stock_minimo: p.inventario.stock_minimo,
          ubicacion: p.inventario.ubicacion,
        }
      : null,
  }));

  const cats: CategoriaDTO[] = categorias.map((c) => ({
    id_categoria: c.id_categoria,
    nombre: c.nombre,
    estado: c.estado,
  }));

  const provs: ProveedorDTO[] = proveedores.map((p) => ({
    id_proveedor: p.id_proveedor,
    razon_social: p.razon_social,
    estado: p.estado,
  }));

  return (
    <>
      <PageHeader title="Productos" subtitle="Registra, actualiza y consulta productos del catálogo" />
      <ProductosTable productos={data} categorias={cats} proveedores={provs} />
    </>
  );
}