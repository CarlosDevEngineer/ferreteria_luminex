import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { ComprasClient } from "./components/ComprasClient";
import type { CompraDTO, ProveedorOption, ProductoCompraOption } from "./components/types";

export const dynamic = "force-dynamic";

export default async function ComprasPage() {
  const [compras, proveedores, productos] = await Promise.all([
    prisma.compras.findMany({
      include: {
        proveedores: true,
        usuarios: true,
        detalle_compra: { include: { productos: true }, orderBy: { id_detalle_compra: "asc" } },
      },
      orderBy: { fecha_compra: "desc" },
    }),
    prisma.proveedores.findMany({ where: { estado: true }, orderBy: { razon_social: "asc" } }),
    prisma.productos.findMany({ where: { estado: true }, include: { inventario: true }, orderBy: { nombre: "asc" } }),
  ]);

  const data: CompraDTO[] = compras.map((c) => ({
    id_compra: c.id_compra,
    numero_factura: c.numero_factura,
    fecha_compra: c.fecha_compra.toISOString(),
    tipo_comprobante: c.tipo_comprobante,
    subtotal: Number(c.subtotal),
    descuento: Number(c.descuento),
    total: Number(c.total),
    estado: c.estado,
    observaciones: c.observaciones,
    proveedor: { id_proveedor: c.proveedores.id_proveedor, razon_social: c.proveedores.razon_social },
    usuario: { nombre: c.usuarios.nombre, apellido: c.usuarios.apellido },
    detalle: c.detalle_compra.map((d) => ({
      id_detalle_compra: d.id_detalle_compra,
      cantidad: d.cantidad,
      precio_unitario: Number(d.precio_unitario),
      subtotal: Number(d.subtotal),
      producto: { codigo: d.productos.codigo, nombre: d.productos.nombre },
    })),
  }));

  const proveedoresOpt: ProveedorOption[] = proveedores.map((p) => ({
    id_proveedor: p.id_proveedor,
    razon_social: p.razon_social,
    estado: p.estado,
  }));

  const productosOpt: ProductoCompraOption[] = productos.map((p) => ({
    id_producto: p.id_producto,
    codigo: p.codigo,
    nombre: p.nombre,
    unidad_medida: p.unidad_medida,
    precio_compra: Number(p.precio_compra),
    stock_actual: p.inventario?.stock_actual ?? 0,
  }));

  return (
    <>
      <PageHeader title="Compras" subtitle="Registra compras a proveedores; el stock se actualiza automáticamente" />
      <ComprasClient compras={data} proveedores={proveedoresOpt} productos={productosOpt} />
    </>
  );
}