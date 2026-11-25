import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { asStr, requireSession } from "@/lib/api";

function whereCliente(q: string): Prisma.clientesWhereInput {
  if (!q) return {};
  return {
    OR: [
      { nombre: { contains: q, mode: "insensitive" } },
      { apellido: { contains: q, mode: "insensitive" } },
      { ci_nit: { contains: q, mode: "insensitive" } },
      { telefono: { contains: q } },
    ],
  };
}

export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const url = new URL(request.url);
  const q = asStr(url.searchParams.get("q"));

  const clientes = await prisma.clientes.findMany({
    where: whereCliente(q),
    include: { _count: { select: { ventas: true } } },
    orderBy: { nombre: "asc" },
  });

  return NextResponse.json({ clientes });
}

export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const body = await request.json().catch(() => null);

  const nombre = asStr(body?.nombre);
  const apellido = asStr(body?.apellido) || null;
  const ciNit = asStr(body?.ci_nit) || null;
  const telefono = asStr(body?.telefono) || null;
  const correo = asStr(body?.correo) || null;
  const direccion = asStr(body?.direccion) || null;

  if (!nombre) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  }

  const cliente = await prisma.clientes.create({
    data: { nombre, apellido, ci_nit: ciNit, telefono, correo, direccion },
  });

  return NextResponse.json({ ok: true, cliente }, { status: 201 });
}