import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asInt, asStr, requireAdmin } from "@/lib/api";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const idCategoria = asInt(id);
  if (!idCategoria) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const nombre = asStr(body?.nombre);
  if (!nombre) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  }

  const current = await prisma.categorias.findUnique({ where: { id_categoria: idCategoria } });
  if (!current) return NextResponse.json({ error: "Categoría no encontrada" }, { status: 404 });

  if (nombre !== current.nombre) {
    const exists = await prisma.categorias.findUnique({ where: { nombre } });
    if (exists) {
      return NextResponse.json({ error: "La categoría ya existe" }, { status: 409 });
    }
  }

  const categoria = await prisma.categorias.update({
    where: { id_categoria: idCategoria },
    data: {
      nombre,
      descripcion: asStr(body?.descripcion) || null,
      estado: body?.estado !== undefined ? body.estado === true : current.estado,
    },
  });

  return NextResponse.json({ ok: true, categoria });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const idCategoria = asInt(id);
  if (!idCategoria) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const estado = body?.estado;
  if (estado === undefined) {
    return NextResponse.json({ error: "Falta el estado" }, { status: 400 });
  }

  const categoria = await prisma.categorias.update({
    where: { id_categoria: idCategoria },
    data: { estado: estado === true },
  });

  return NextResponse.json({ ok: true, categoria });
}