import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asDecimal, asInt, asStr, requireSession } from "@/lib/api";

const METODOS_PAGO = ["EFECTIVO", "TARJETA", "TRANSFERENCIA"];

export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const url = new URL(request.url);
  const desde = url.searchParams.get("desde");
  const hasta = url.searchParams.get("hasta");
  const idCliente = asInt(url.searchParams.get("cliente"));
  const qCliente = asStr(url.searchParams.get("q_cliente"));
  const idProducto = asInt(url.searchParams.get("producto"));

  const where: Record<string, unknown> = {};

  if (desde || hasta) {
    const rango: Record<string, Date> = {};
    if (desde) rango.gte = new Date(desde);
    if (hasta) {
      const h = new Date(hasta);
      h.setHours(23, 59, 59, 999);
      rango.lte = h;
    }
    where.fecha_venta = rango;
  }

  if (idCliente) {
    where.id_cliente = idCliente;
  } else if (qCliente) {
    where.clientes = {
      OR: [
        { nombre: { contains: qCliente, mode: "insensitive" } },
        { apellido: { contains: qCliente, mode: "insensitive" } },
        { ci_nit: { contains: qCliente, mode: "insensitive" } },
      ],
    };
  }

  if (idProducto) {
    where.detalle_venta = { some: { id_producto: idProducto } };
  }

  const ventas = await prisma.ventas.findMany({
    where,
    include: {
      clientes: true,
      usuarios: { select: { id_usuario: true, nombre: true, apellido: true } },
      detalle_venta: { include: { productos: true }, orderBy: { id_detalle_venta: "asc" } },
    },
    orderBy: { fecha_venta: "desc" },
  });

  return NextResponse.json({ ventas });
}

export async function POST(request: Request) {
  const { error, session } = await requireSession();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const itemsRaw: unknown[] = Array.isArray(body?.items) ? body.items : [];

  if (itemsRaw.length === 0) {
    return NextResponse.json({ error: "Agrega al menos un producto a la venta" }, { status: 400 });
  }

  const idUsuarioSesion = asInt(session?.sub);
  const metodoPago = METODOS_PAGO.includes(asStr(body?.metodo_pago))
    ? asStr(body?.metodo_pago)
    : "EFECTIVO";
  const tipoComprobante = asStr(body?.tipo_comprobante) || "FACTURA";
  const observaciones = asStr(body?.observaciones) || null;
  const descuentoGlobal = Math.max(0, asDecimal(body?.descuento));

  const idClienteRaw = asInt(body?.id_cliente);
  const clienteData = body?.cliente;

  let idCliente: number | null = null;

  if (idClienteRaw) {
    const existe = await prisma.clientes.findUnique({ where: { id_cliente: idClienteRaw } });
    if (!existe) {
      return NextResponse.json({ error: "El cliente seleccionado no existe" }, { status: 400 });
    }
    idCliente = idClienteRaw;
  } else if (clienteData && asStr(clienteData.nombre)) {
    const nombre = asStr(clienteData.nombre);
    const apellido = asStr(clienteData.apellido) || null;
    const ciNit = asStr(clienteData.ci_nit) || null;
    const telefono = asStr(clienteData.telefono) || null;

    const existente = ciNit
      ? await prisma.clientes.findFirst({ where: { ci_nit: ciNit } })
      : null;

    if (existente) {
      idCliente = existente.id_cliente;
    } else {
      const nuevo = await prisma.clientes.create({
        data: {
          nombre,
          apellido,
          ci_nit: ciNit,
          telefono,
          correo: asStr(clienteData.correo) || null,
          direccion: asStr(clienteData.direccion) || null,
        },
      });
      idCliente = nuevo.id_cliente;
    }
  }

  type Item = { idProducto: number; cantidad: number; descuento: number };
  const items: Item[] = itemsRaw.map((raw) => {
    const it = raw as Record<string, unknown>;
    return {
      idProducto: asInt(it.id_producto),
      cantidad: asInt(it.cantidad),
      descuento: Math.max(0, asDecimal(it.descuento)),
    };
  });

  if (items.some((i) => !i.idProducto || i.cantidad <= 0)) {
    return NextResponse.json({ error: "Cada ítem requiere producto y cantidad válida" }, { status: 400 });
  }

  const productos = await prisma.productos.findMany({
    where: { id_producto: { in: items.map((i) => i.idProducto) } },
    include: { inventario: true },
  });

  const productosMap = new Map(productos.map((p) => [p.id_producto, p]));

  for (const item of items) {
    const p = productosMap.get(item.idProducto);
    if (!p) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 400 });
    }
    if (!p.estado) {
      return NextResponse.json({ error: `El producto "${p.nombre}" está inactivo` }, { status: 400 });
    }
    if (!p.inventario) {
      return NextResponse.json({ error: `El producto "${p.nombre}" no tiene inventario` }, { status: 400 });
    }
    if (p.inventario.stock_actual < item.cantidad) {
      return NextResponse.json(
        { error: `Stock insuficiente de "${p.nombre}" (disponible: ${p.inventario.stock_actual})` },
        { status: 400 }
      );
    }
  }

  const year = new Date().getFullYear();
  const prefix = `FV-${year}-`;

  const detalle = items.map((item) => {
    const p = productosMap.get(item.idProducto)!;
    const precio = Number(p.precio_venta);
    const cantidad = item.cantidad;
    const base = cantidad * precio;
    const descuentoLinea = Math.min(item.descuento, base);
    return {
      id_producto: item.idProducto,
      cantidad,
      precio_unitario: precio,
      descuento: descuentoLinea,
      subtotal: base - descuentoLinea,
    };
  });

  const subtotal = detalle.reduce((acc, d) => acc + Number(d.subtotal), 0);
  const descuentoAplicado = Math.min(descuentoGlobal, subtotal);
  const total = Math.max(0, subtotal - descuentoAplicado);

  const venta = await prisma.$transaction(async (tx) => {
    // Serializa la numeracion de facturas del ejercicio. El lock consultivo de
    // ambito transaccional se toma antes del conteo y se libera al confirmar o
    // revertir, de modo que dos ventas concurrentes no puedan leer el mismo
    // numero y emitir el mismo correlativo.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`ventas_factura:${year}`}))`;

    const countFacturas = await tx.ventas.count({
      where: { numero_factura: { startsWith: prefix } },
    });
    const numeroFactura = `${prefix}${String(countFacturas + 1).padStart(6, "0")}`;

    const v = await tx.ventas.create({
      data: {
        id_cliente: idCliente,
        id_usuario: idUsuarioSesion,
        numero_factura: numeroFactura,
        tipo_comprobante: tipoComprobante,
        metodo_pago: metodoPago,
        subtotal,
        descuento: descuentoAplicado,
        total,
        observaciones,
        detalle_venta: { create: detalle },
      },
      include: {
        clientes: true,
        usuarios: { select: { id_usuario: true, nombre: true, apellido: true } },
        detalle_venta: { include: { productos: true } },
      },
    });

    for (const item of items) {
      await tx.inventario.update({
        where: { id_producto: item.idProducto },
        data: {
          stock_actual: { decrement: item.cantidad },
          fecha_actualizacion: new Date(),
        },
      });
      await tx.movimientos_inventario.create({
        data: {
          id_producto: item.idProducto,
          id_usuario: idUsuarioSesion,
          tipo_movimiento: "SALIDA",
          cantidad: item.cantidad,
          motivo: `Venta ${numeroFactura}`,
        },
      });
    }

    return v;
  });

  return NextResponse.json({ ok: true, venta }, { status: 201 });
}