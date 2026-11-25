import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asInt, asStr, requireSession } from "@/lib/api";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const idProducto = asInt(id);
  if (!idProducto) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);

  const stockActual = asInt(body?.stock_actual, -1);
  const stockMinimo = asInt(body?.stock_minimo, -1);
  const ubicacion = body?.ubicacion === undefined ? undefined : asStr(body?.ubicacion) || null;

  if (stockActual < 0 && stockMinimo < 0 && ubicacion === undefined) {
    return NextResponse.json({ error: "No hay datos para actualizar" }, { status: 400 });
  }

  const inv = await prisma.inventario.findUnique({ where: { id_producto: idProducto } });
  if (!inv) return NextResponse.json({ error: "Inventario no encontrado" }, { status: 404 });

  const dif = stockActual >= 0 ? stockActual - inv.stock_actual : 0;
  const idUsuarioSesion = asInt(session?.sub);

  const updated = await prisma.$transaction(async (tx) => {
    const r = await tx.inventario.update({
      where: { id_producto: idProducto },
      data: {
        ...(stockActual >= 0 ? { stock_actual: stockActual } : {}),
        ...(stockMinimo >= 0 ? { stock_minimo: stockMinimo } : {}),
        ...(ubicacion !== undefined ? { ubicacion } : {}),
        fecha_actualizacion: new Date(),
      },
      include: { productos: true },
    });

    if (stockActual >= 0 && dif !== 0) {
      await tx.movimientos_inventario.create({
        data: {
          id_producto: idProducto,
          id_usuario: idUsuarioSesion,
          tipo_movimiento: dif > 0 ? "ENTRADA" : "SALIDA",
          cantidad: Math.abs(dif),
          motivo: "Ajuste manual de stock",
        },
      });
    }

    return r;
  });

  return NextResponse.json({ ok: true, inventario: updated });
}