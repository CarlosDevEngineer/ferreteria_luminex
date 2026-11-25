import { prisma } from "@/lib/prisma";
import { asStr } from "@/lib/api";
import {
  comprasPorProveedor,
  parseRango,
  resumenInventario,
  resumenVentas,
  totalDescuento,
  ventasPorDia,
  ventasPorMetodoPago,
  ventasPorProducto,
  ventasPorVendedor,
  type CompraReporte,
  type ProductoReporte,
  type VentaReporte,
} from "@/lib/reportes";
import { PageHeader } from "../components/Table";
import { ReportesClient } from "./components/ReportesClient";
import type { ReporteDatos } from "./components/types";

export const dynamic = "force-dynamic";

const TIPOS = ["ventas", "compras", "inventario"] as const;
type Tipo = (typeof TIPOS)[number];

function porDefecto(d: Date) {
  const copia = new Date(d);
  copia.setDate(1);
  copia.setHours(0, 0, 0, 0);
  return copia.toISOString().slice(0, 10);
}

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const tipoParam = asStr(Array.isArray(params.tipo) ? params.tipo[0] : params.tipo);
  const tipo: Tipo = TIPOS.includes(tipoParam as Tipo) ? (tipoParam as Tipo) : "ventas";

  const hoy = new Date().toISOString().slice(0, 10);
  const desde =
    asStr(Array.isArray(params.desde) ? params.desde[0] : params.desde) || porDefecto(new Date());
  const hasta = asStr(Array.isArray(params.hasta) ? params.hasta[0] : params.hasta) || hoy;
  const rango = parseRango(desde, hasta);

  const vacio: ReporteDatos = {
    tipo,
    desde,
    hasta,
    ventas: [],
    compras: [],
    productos: [],
    resumenVentas: null,
    resumenCompras: null,
    resumenInventario: null,
    porDia: [],
    porProducto: [],
    porVendedor: [],
    porMetodoPago: [],
    porProveedor: [],
  };

  if (tipo === "inventario") {
    const productos = await prisma.productos.findMany({
      where: { estado: true },
      include: { inventario: true },
      orderBy: { nombre: "asc" },
    });

    const data: ProductoReporte[] = productos.map((p) => ({
      codigo: p.codigo,
      nombre: p.nombre,
      unidad_medida: p.unidad_medida,
      precio_compra: Number(p.precio_compra),
      precio_venta: Number(p.precio_venta),
      stock_actual: p.inventario?.stock_actual ?? 0,
      stock_minimo: p.inventario?.stock_minimo ?? p.stock_minimo,
    }));

    return (
      <>
        <PageHeader
          title="Reportes"
          subtitle="Analiza las ventas, las compras y las existencias de la ferretería"
        />
        <ReportesClient
          d={{
            ...vacio,
            productos: data.map((p) => ({
              codigo: p.codigo,
              nombre: p.nombre,
              unidad_medida: p.unidad_medida,
              stock_actual: p.stock_actual,
              stock_minimo: p.stock_minimo,
              precio_compra: p.precio_compra,
              precio_venta: p.precio_venta,
              valor: Number((p.stock_actual * p.precio_compra).toFixed(2)),
              bajo: p.stock_actual <= p.stock_minimo,
            })),
            resumenInventario: resumenInventario(data),
          }}
        />
      </>
    );
  }

  if (tipo === "compras") {
    const compras = await prisma.compras.findMany({
      where: { fecha_compra: rango },
      include: {
        proveedores: true,
        usuarios: { select: { nombre: true, apellido: true } },
        detalle_compra: { include: { productos: true } },
      },
      orderBy: { fecha_compra: "desc" },
    });

    const data: CompraReporte[] = compras.map((c) => ({
      numero_factura: c.numero_factura,
      fecha_compra: c.fecha_compra,
      subtotal: Number(c.subtotal),
      descuento: Number(c.descuento),
      total: Number(c.total),
      proveedor: c.proveedores.razon_social,
      usuario: `${c.usuarios.nombre} ${c.usuarios.apellido}`,
      detalle: c.detalle_compra.map((d) => ({
        producto: d.productos.nombre,
        codigo: d.productos.codigo,
        cantidad: d.cantidad,
        subtotal: Number(d.subtotal),
      })),
    }));

    return (
      <>
        <PageHeader
          title="Reportes"
          subtitle="Analiza las ventas, las compras y las existencias de la ferretería"
        />
        <ReportesClient
          d={{
            ...vacio,
            compras: data.map((c) => ({
              numero_factura: c.numero_factura,
              fecha_compra: new Date(c.fecha_compra).toISOString(),
              subtotal: c.subtotal,
              descuento: c.descuento,
              total: c.total,
              proveedor: c.proveedor,
              usuario: c.usuario,
              items: c.detalle.length,
            })),
            resumenCompras: { cantidad: data.length, ...totalDescuento(data) },
            porProveedor: comprasPorProveedor(data),
          }}
        />
      </>
    );
  }

  const ventas = await prisma.ventas.findMany({
    where: { fecha_venta: rango },
    include: {
      clientes: true,
      usuarios: { select: { nombre: true, apellido: true } },
      detalle_venta: { include: { productos: true } },
    },
    orderBy: { fecha_venta: "desc" },
  });

  const data: VentaReporte[] = ventas.map((v) => ({
    numero_factura: v.numero_factura,
    fecha_venta: v.fecha_venta,
    metodo_pago: v.metodo_pago,
    subtotal: Number(v.subtotal),
    descuento: Number(v.descuento),
    total: Number(v.total),
    cliente: v.clientes
      ? `${v.clientes.nombre} ${v.clientes.apellido ?? ""}`.trim()
      : "Público general",
    usuario: `${v.usuarios.nombre} ${v.usuarios.apellido}`,
    detalle: v.detalle_venta.map((d) => ({
      producto: d.productos.nombre,
      codigo: d.productos.codigo,
      cantidad: d.cantidad,
      subtotal: Number(d.subtotal),
    })),
  }));

  return (
    <>
      <PageHeader
        title="Reportes"
        subtitle="Analiza las ventas, las compras y las existencias de la ferretería"
      />
      <ReportesClient
        d={{
          ...vacio,
          ventas: data.map((v) => ({
            numero_factura: v.numero_factura,
            fecha_venta: new Date(v.fecha_venta).toISOString(),
            metodo_pago: v.metodo_pago,
            subtotal: v.subtotal,
            descuento: v.descuento,
            total: v.total,
            cliente: v.cliente,
            usuario: v.usuario,
            items: v.detalle.length,
          })),
          resumenVentas: resumenVentas(data),
          porDia: ventasPorDia(data),
          porProducto: ventasPorProducto(data),
          porVendedor: ventasPorVendedor(data),
          porMetodoPago: ventasPorMetodoPago(data),
        }}
      />
    </>
  );
}
