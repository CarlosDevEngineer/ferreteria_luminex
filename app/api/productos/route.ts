import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asDecimal, asInt, asStr, requireSession } from "@/lib/api";

export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const url = new URL(request.url);
  const q = asStr(url.searchParams.get("q"));
  const idCategoria = asInt(url.searchParams.get("categoria"));
  const estado = url.searchParams.get("estado");

  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { codigo: { contains: q, mode: "insensitive" } },
      { nombre: { contains: q, mode: "insensitive" } },
      { categorias: { nombre: { contains: q, mode: "insensitive" } } },
    ];
  }
  if (idCategoria) where.id_categoria = idCategoria;
  if (estado === "1" || estado === "true") where.estado = true;
  if (estado === "0" || estado === "false") where.estado = false;

  const productos = await prisma.productos.findMany({
    where,
    include: { categorias: true, proveedores: true, inventario: true },
    orderBy: { nombre: "asc" },
  });

  return NextResponse.json({ productos });
}

export async function POST(request: Request) {
  const { error, session } = await requireSession();
  if (error) return error;

  const idUsuarioSesion = asInt(session?.sub);

  const body = await request.json().catch(() => null);

  const idCategoria = asInt(body?.id_categoria);
  const idProveedor = asInt(body?.id_proveedor);
  const codigo = asStr(body?.codigo);
  const nombre = asStr(body?.nombre);
  const descripcion = asStr(body?.descripcion) || null;
  const unidadMedida = asStr(body?.unidad_medida);
  const precioCompra = asDecimal(body?.precio_compra);
  const precioVenta = asDecimal(body?.precio_venta);
  const stockMinimo = asInt(body?.stock_minimo);
  const stockActual = asInt(body?.stock_actual);
  const ubicacion = asStr(body?.ubicacion) || null;
  const estado = body?.estado !== false;

  if (!idCategoria || !idProveedor || !codigo || !nombre || !unidadMedida) {
    return NextResponse.json(
      { error: "Categoría, proveedor, código, nombre y unidad de medida son obligatorios" },
      { status: 400 }
    );
  }

  const categoria = await prisma.categorias.findUnique({
    where: { id_categoria: idCategoria },
  });
  if (!categoria || !categoria.estado) {
    return NextResponse.json({ error: "Categoría inválida" }, { status: 400 });
  }

  const proveedor = await prisma.proveedores.findUnique({
    where: { id_proveedor: idProveedor },
  });
  if (!proveedor || !proveedor.estado) {
    return NextResponse.json({ error: "Proveedor inválido" }, { status: 400 });
  }

  const exists = await prisma.productos.findUnique({ where: { codigo } });
  if (exists) {
    return NextResponse.json({ error: "El código de producto ya existe" }, { status: 409 });
  }

  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.productos.create({
      data: {
        id_categoria: idCategoria,
        id_proveedor: idProveedor,
        codigo,
        nombre,
        descripcion,
        unidad_medida: unidadMedida,
        precio_compra: precioCompra,
        precio_venta: precioVenta,
        stock_minimo: stockMinimo,
        estado,
      },
      include: { categorias: true, proveedores: true, inventario: true },
    });

    await tx.inventario.create({
      data: {
        id_producto: p.id_producto,
        stock_actual: stockActual,
        stock_minimo: stockMinimo,
        ubicacion,
      },
    });

    if (stockActual > 0) {
      await tx.movimientos_inventario.create({
        data: {
          id_producto: p.id_producto,
          id_usuario: idUsuarioSesion,
          tipo_movimiento: "ENTRADA",
          cantidad: stockActual,
          motivo: "Registro inicial de producto",
        },
      });
    }

    return p;
  });

  return NextResponse.json({ ok: true, producto: product }, { status: 201 });
}