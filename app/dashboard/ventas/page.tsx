import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { VentasClient } from "./components/VentasClient";
import type { VentaDTO, ClienteOption, ProductoOption } from "./components/types";

export const dynamic = "force-dynamic";

export default async function VentasPage() {
  const [ventas, clientes, productos] = await Promise.all([
    prisma.ventas.findMany({
      include: {
        clientes: true,
        usuarios: true,
        detalle_venta: {
          include: { productos: true },
          orderBy: { id_detalle_venta: "asc" },
        },
      },
      orderBy: { fecha_venta: "desc" },
    }),
    prisma.clientes.findMany({ where: { estado: true }, orderBy: { nombre: "asc" } }),
    prisma.productos.findMany({
      where: { estado: true },
      include: { inventario: true },
      orderBy: { nombre: "asc" },
    }),
  ]);

  const data: VentaDTO[] = ventas.map((v) => ({
    id_venta: v.id_venta,
    numero_factura: v.numero_factura,
    fecha_venta: v.fecha_venta.toISOString(),
    metodo_pago: v.metodo_pago,
    tipo_comprobante: v.tipo_comprobante,
    subtotal: Number(v.subtotal),
    descuento: Number(v.descuento),
    total: Number(v.total),
    estado: v.estado,
    observaciones: v.observaciones,
    cliente: v.clientes
      ? {
          id_cliente: v.clientes.id_cliente,
          nombre: v.clientes.nombre,
          apellido: v.clientes.apellido,
          ci_nit: v.clientes.ci_nit,
          telefono: v.clientes.telefono,
        }
      : null,
    usuario: { nombre: v.usuarios.nombre, apellido: v.usuarios.apellido },
    detalle: v.detalle_venta.map((d) => ({
      id_detalle_venta: d.id_detalle_venta,
      cantidad: d.cantidad,
      precio_unitario: Number(d.precio_unitario),
      descuento: Number(d.descuento),
      subtotal: Number(d.subtotal),
      producto: { id_producto: d.productos.id_producto, codigo: d.productos.codigo, nombre: d.productos.nombre },
    })),
  }));

  const clientesOpt: ClienteOption[] = clientes.map((c) => ({
    id_cliente: c.id_cliente,
    nombre: c.nombre,
    apellido: c.apellido,
    ci_nit: c.ci_nit,
    telefono: c.telefono,
  }));

  const productosOpt: ProductoOption[] = productos.map((p) => ({
    id_producto: p.id_producto,
    codigo: p.codigo,
    nombre: p.nombre,
    unidad_medida: p.unidad_medida,
    precio_venta: Number(p.precio_venta),
    stock_actual: p.inventario?.stock_actual ?? 0,
    estado: p.estado,
  }));

  return (
    <>
      <PageHeader title="Ventas" subtitle="Registra ventas y consulta el historial por fecha, cliente o producto" />
      <VentasClient ventas={data} clientes={clientesOpt} productos={productosOpt} />
    </>
  );
}