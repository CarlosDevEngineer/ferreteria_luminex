import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { asInt, asStr, requireAdmin } from "@/lib/api";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const idUsuario = asInt(id);
  if (!idUsuario) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);

  const nombre = asStr(body?.nombre);
  const apellido = asStr(body?.apellido);
  const usuario = asStr(body?.usuario);
  const idRol = asInt(body?.id_rol);
  const telefono = asStr(body?.telefono) || null;
  const correo = asStr(body?.correo) || null;
  const password = asStr(body?.password);

  if (!nombre || !apellido || !usuario) {
    return NextResponse.json(
      { error: "Nombre, apellido y usuario son obligatorios" },
      { status: 400 }
    );
  }

  const current = await prisma.usuarios.findUnique({ where: { id_usuario: idUsuario } });
  if (!current) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

  if (usuario !== current.usuario) {
    const exists = await prisma.usuarios.findUnique({ where: { usuario } });
    if (exists) {
      return NextResponse.json({ error: "El nombre de usuario ya existe" }, { status: 409 });
    }
  }

  if (idRol) {
    const rol = await prisma.roles.findUnique({ where: { id_rol: idRol } });
    if (!rol || !rol.estado) {
      return NextResponse.json({ error: "Rol inválido" }, { status: 400 });
    }
  }

  const data: Record<string, unknown> = {
    nombre,
    apellido,
    usuario,
    id_rol: idRol || current.id_rol,
    telefono,
    correo,
    estado: body?.estado !== undefined ? body.estado === true : current.estado,
  };

  if (password) {
    data.password = await bcrypt.hash(password, 10);
  }

  const user = await prisma.usuarios.update({
    where: { id_usuario: idUsuario },
    data,
    omit: { password: true },
    include: { roles: true },
  });

  return NextResponse.json({ ok: true, usuario: user });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const idUsuario = asInt(id);
  if (!idUsuario) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const estado = body?.estado;

  if (estado === undefined) {
    return NextResponse.json({ error: "Falta el estado" }, { status: 400 });
  }

  const user = await prisma.usuarios.update({
    where: { id_usuario: idUsuario },
    data: { estado: estado === true },
    omit: { password: true },
  });

  return NextResponse.json({ ok: true, usuario: user });
}