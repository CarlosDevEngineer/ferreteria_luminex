import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asDecimal, asInt, asStr, requireAdmin } from "@/lib/api";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const url = new URL(request.url);
  const desde = url.searchParams.get("desde");
  const hasta = url.searchParams.get("hasta");
  const idProveedor = asInt(url.searchParams.get("proveedor"));

  const where: Record<string, unknown> = {};
  if (desde || hasta) {
    const rango: Record<string, Date> = {};
    if (desde) rango.gte = new Date(desde);
    if (hasta) {
      const h = new Date(hasta);
      h.setHours(23, 59, 59, 999);
      rango.lte = h;
    }
    where.fecha_compra = rango;
  }
  if (idProveedor) where.id_proveedor = idProveedor;

  const compras = await prisma.compras.findMany({
    where,
    include: {
      proveedores: true,
      usuarios: { select: { id_usuario: true, nombre: true, apellido: true } },
      detalle_compra: { include: { productos: true }, orderBy: { id_detalle_compra: "asc" } },
    },
    orderBy: { fecha_compra: "desc" },
  });

  return NextResponse.json({ compras });
}

export async function POST(request: Request) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const itemsRaw: unknown[] = Array.isArray(body?.items) ? body.items : [];

  if (itemsRaw.length === 0) {
    return NextResponse.json({ error: "Agrega al menos un producto a la compra" }, { status: 400 });
  }

  const idProveedor = asInt(body?.id_proveedor);
  const idUsuarioSesion = asInt(session?.sub);
  const numeroFactura = asStr(body?.numero_factura) || null;
  const tipoComprobante = asStr(body?.tipo_comprobante) || "FACTURA";
  const observaciones = asStr(body?.observaciones) || null;
  const descuentoGlobal = Math.max(0, asDecimal(body?.descuento));

  if (!idProveedor) {
    return NextResponse.json({ error: "Selecciona un proveedor" }, { status: 400 });
  }

  const proveedor = await prisma.proveedores.findUnique({ where: { id_proveedor: idProveedor } });
  if (!proveedor || !proveedor.estado) {
    return NextResponse.json({ error: "Proveedor inválido" }, { status: 400 });
  }

  const items = itemsRaw.map((raw) => {
    const it = raw as Record<string, unknown>;
    return {
      idProducto: asInt(it.id_producto),
      cantidad: asInt(it.cantidad),
      precioUnitario: asDecimal(it.precio_unitario),
    };
  });

  if (items.some((i) => !i.idProducto || i.cantidad <= 0 || i.precioUnitario <= 0)) {
    return NextResponse.json(
      { error: "Cada ítem requiere producto, cantidad y precio de compra válidos" },
      { status: 400 }
    );
  }

  const productos = await prisma.productos.findMany({
    where: { id_producto: { in: items.map((i) => i.idProducto) } },
    include: { inventario: true },
  });
  const productosMap = new Map(productos.map((p) => [p.id_producto, p]));

  for (const item of items) {
    if (!productosMap.has(item.idProducto)) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 400 });
    }
  }

  const detalle = items.map((item) => {
    const cantidad = item.cantidad;
    const base = cantidad * item.precioUnitario;
    return {
      id_producto: item.idProducto,
      cantidad,
      precio_unitario: item.precioUnitario,
      subtotal: base,
    };
  });

  const subtotal = detalle.reduce((acc, d) => acc + Number(d.subtotal), 0);
  const descuentoAplicado = Math.min(descuentoGlobal, subtotal);
  const total = Math.max(0, subtotal - descuentoAplicado);

  const compra = await prisma.$transaction(async (tx) => {
    const c = await tx.compras.create({
      data: {
        id_proveedor: idProveedor,
        id_usuario: idUsuarioSesion,
        numero_factura: numeroFactura,
        tipo_comprobante: tipoComprobante,
        subtotal,
        descuento: descuentoAplicado,
        total,
        observaciones,
        detalle_compra: { create: detalle },
      },
      include: {
        proveedores: true,
        usuarios: { select: { id_usuario: true, nombre: true, apellido: true } },
        detalle_compra: { include: { productos: true } },
      },
    });

    for (const item of items) {
      const inv = productosMap.get(item.idProducto)!.inventario;
      if (inv) {
        await tx.inventario.update({
          where: { id_producto: item.idProducto },
          data: {
            stock_actual: { increment: item.cantidad },
            fecha_actualizacion: new Date(),
          },
        });
      } else {
        await tx.inventario.create({
          data: {
            id_producto: item.idProducto,
            stock_actual: item.cantidad,
            stock_minimo: 0,
          },
        });
      }
      await tx.movimientos_inventario.create({
        data: {
          id_producto: item.idProducto,
          id_usuario: idUsuarioSesion,
          tipo_movimiento: "ENTRADA",
          cantidad: item.cantidad,
          motivo: "Compra a proveedor",
        },
      });
    }

    return c;
  });

  return NextResponse.json({ ok: true, compra }, { status: 201 });
}