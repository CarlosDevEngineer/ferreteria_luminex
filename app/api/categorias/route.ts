import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asStr, requireSession, requireAdmin } from "@/lib/api";

export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const categorias = await prisma.categorias.findMany({
    include: { _count: { select: { productos: true } } },
    orderBy: { nombre: "asc" },
  });

  return NextResponse.json({ categorias });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const nombre = asStr(body?.nombre);

  if (!nombre) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  }

  const exists = await prisma.categorias.findUnique({ where: { nombre } });
  if (exists) {
    return NextResponse.json({ error: "La categoría ya existe" }, { status: 409 });
  }

  const categoria = await prisma.categorias.create({
    data: {
      nombre,
      descripcion: asStr(body?.descripcion) || null,
    },
  });

  return NextResponse.json({ ok: true, categoria }, { status: 201 });
}