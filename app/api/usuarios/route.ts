import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { asInt, asStr, requireAdmin } from "@/lib/api";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const usuarios = await prisma.usuarios.findMany({
    omit: { password: true },
    include: { roles: true },
    orderBy: { nombre: "asc" },
  });
  return NextResponse.json({ usuarios });
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await request.json().catch(() => null);

  const nombre = asStr(body?.nombre);
  const apellido = asStr(body?.apellido);
  const usuario = asStr(body?.usuario);
  const password = asStr(body?.password);
  const idRol = asInt(body?.id_rol);
  const telefono = asStr(body?.telefono) || null;
  const correo = asStr(body?.correo) || null;
  const estado = body?.estado !== false;

  if (!nombre || !apellido || !usuario || !password || !idRol) {
    return NextResponse.json(
      { error: "Nombre, apellido, usuario, contraseña y rol son obligatorios" },
      { status: 400 }
    );
  }

  const exists = await prisma.usuarios.findUnique({ where: { usuario } });
  if (exists) {
    return NextResponse.json({ error: "El nombre de usuario ya existe" }, { status: 409 });
  }

  const rol = await prisma.roles.findUnique({ where: { id_rol: idRol } });
  if (!rol || !rol.estado) {
    return NextResponse.json({ error: "Rol inválido" }, { status: 400 });
  }

  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.usuarios.create({
    data: {
      nombre,
      apellido,
      usuario,
      password: hash,
      id_rol: idRol,
      telefono,
      correo,
      estado,
    },
    omit: { password: true },
    include: { roles: true },
  });

  return NextResponse.json({ ok: true, usuario: user }, { status: 201 });
}