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
  const idProveedor = asInt(id);
  if (!idProveedor) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const razonSocial = asStr(body?.razon_social);
  if (!razonSocial) {
    return NextResponse.json({ error: "La razón social es obligatoria" }, { status: 400 });
  }

  const current = await prisma.proveedores.findUnique({
    where: { id_proveedor: idProveedor },
  });
  if (!current) return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 });

  const proveedor = await prisma.proveedores.update({
    where: { id_proveedor: idProveedor },
    data: {
      razon_social: razonSocial,
      contacto: asStr(body?.contacto) || null,
      nit: asStr(body?.nit) || null,
      telefono: asStr(body?.telefono) || null,
      correo: asStr(body?.correo) || null,
      direccion: asStr(body?.direccion) || null,
      estado: body?.estado !== undefined ? body.estado === true : current.estado,
    },
  });

  return NextResponse.json({ ok: true, proveedor });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const idProveedor = asInt(id);
  if (!idProveedor) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const estado = body?.estado;
  if (estado === undefined) {
    return NextResponse.json({ error: "Falta el estado" }, { status: 400 });
  }

  const proveedor = await prisma.proveedores.update({
    where: { id_proveedor: idProveedor },
    data: { estado: estado === true },
  });

  return NextResponse.json({ ok: true, proveedor });
}