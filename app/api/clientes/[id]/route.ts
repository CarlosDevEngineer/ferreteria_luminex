import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asInt, asStr, requireSession } from "@/lib/api";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const idCliente = asInt(id);
  if (!idCliente) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const nombre = asStr(body?.nombre);

  if (!nombre) {
    return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  }

  const current = await prisma.clientes.findUnique({ where: { id_cliente: idCliente } });
  if (!current) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  const cliente = await prisma.clientes.update({
    where: { id_cliente: idCliente },
    data: {
      nombre,
      apellido: asStr(body?.apellido) || null,
      ci_nit: asStr(body?.ci_nit) || null,
      telefono: asStr(body?.telefono) || null,
      correo: asStr(body?.correo) || null,
      direccion: asStr(body?.direccion) || null,
      estado: body?.estado !== undefined ? body.estado === true : current.estado,
    },
  });

  return NextResponse.json({ ok: true, cliente });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const idCliente = asInt(id);
  if (!idCliente) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const estado = body?.estado;
  if (estado === undefined) {
    return NextResponse.json({ error: "Falta el estado" }, { status: 400 });
  }

  const cliente = await prisma.clientes.update({
    where: { id_cliente: idCliente },
    data: { estado: estado === true },
  });

  return NextResponse.json({ ok: true, cliente });
}