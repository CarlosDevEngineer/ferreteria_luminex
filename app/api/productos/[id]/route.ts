import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asDecimal, asInt, asStr, requireSession } from "@/lib/api";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const idProducto = asInt(id);
  if (!idProducto) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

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

  if (!idCategoria || !idProveedor || !codigo || !nombre || !unidadMedida) {
    return NextResponse.json(
      { error: "Categoría, proveedor, código, nombre y unidad de medida son obligatorios" },
      { status: 400 }
    );
  }

  const current = await prisma.productos.findUnique({ where: { id_producto: idProducto } });
  if (!current) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });

  if (codigo !== current.codigo) {
    const exists = await prisma.productos.findUnique({ where: { codigo } });
    if (exists) {
      return NextResponse.json({ error: "El código de producto ya existe" }, { status: 409 });
    }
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

  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.productos.update({
      where: { id_producto: idProducto },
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
      },
      include: { categorias: true, proveedores: true, inventario: true },
    });

    await tx.inventario.update({
      where: { id_producto: idProducto },
      data: { stock_minimo: stockMinimo },
    });

    return p;
  });

  return NextResponse.json({ ok: true, producto: product });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const idProducto = asInt(id);
  if (!idProducto) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const estado = body?.estado;

  if (estado === undefined) {
    return NextResponse.json({ error: "Falta el estado" }, { status: 400 });
  }

  const product = await prisma.productos.update({
    where: { id_producto: idProducto },
    data: { estado: estado === true },
  });

  return NextResponse.json({ ok: true, producto: product });
}