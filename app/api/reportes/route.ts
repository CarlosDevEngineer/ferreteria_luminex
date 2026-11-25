import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asStr, requireAdmin } from "@/lib/api";
import {
  comprasCSV,
  comprasPorProveedor,
  inventarioCSV,
  parseRango,
  resumenInventario,
  resumenVentas,
  totalDescuento,
  ventasCSV,
  ventasPorDia,
  ventasPorMetodoPago,
  ventasPorProducto,
  ventasPorVendedor,
  type CompraReporte,
  type ProductoReporte,
  type VentaReporte,
} from "@/lib/reportes";

const TIPOS = ["ventas", "compras", "inventario"] as const;
type Tipo = (typeof TIPOS)[number];

function csv(tipo: Tipo, body: string) {
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reporte-${tipo}.csv"`,
    },
  });
}

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const url = new URL(request.url);
  const tipoParam = asStr(url.searchParams.get("tipo")) || "ventas";
  const formato = asStr(url.searchParams.get("formato"));

  if (!TIPOS.includes(tipoParam as Tipo)) {
    return NextResponse.json(
      { error: "Tipo de reporte inválido. Use: ventas, compras o inventario" },
      { status: 400 }
    );
  }

  const tipo = tipoParam as Tipo;
  const desde = asStr(url.searchParams.get("desde")) || null;
  const hasta = asStr(url.searchParams.get("hasta")) || null;
  const rango = parseRango(desde, hasta);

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

    if (formato === "csv") return csv(tipo, inventarioCSV(data));

    return NextResponse.json({ tipo, resumen: resumenInventario(data), productos: data });
  }

  if (tipo === "compras") {
    const compras = await prisma.compras.findMany({
      where: rango.gte || rango.lte ? { fecha_compra: rango } : {},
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

    if (formato === "csv") return csv(tipo, comprasCSV(data));

    return NextResponse.json({
      tipo,
      resumen: { cantidad: data.length, ...totalDescuento(data) },
      por_proveedor: comprasPorProveedor(data),
      compras: data,
    });
  }

  const ventas = await prisma.ventas.findMany({
    where: rango.gte || rango.lte ? { fecha_venta: rango } : {},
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
    cliente: v.clientes ? `${v.clientes.nombre} ${v.clientes.apellido ?? ""}`.trim() : "Público general",
    usuario: `${v.usuarios.nombre} ${v.usuarios.apellido}`,
    detalle: v.detalle_venta.map((d) => ({
      producto: d.productos.nombre,
      codigo: d.productos.codigo,
      cantidad: d.cantidad,
      subtotal: Number(d.subtotal),
    })),
  }));

  if (formato === "csv") return csv(tipo, ventasCSV(data));

  return NextResponse.json({
    tipo,
    resumen: resumenVentas(data),
    por_dia: ventasPorDia(data),
    por_producto: ventasPorProducto(data),
    por_vendedor: ventasPorVendedor(data),
    por_metodo_pago: ventasPorMetodoPago(data),
    ventas: data,
  });
}
