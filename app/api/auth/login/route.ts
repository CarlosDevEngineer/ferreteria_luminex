import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { createSessionToken } from "@/lib/jwt";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  const usuario = typeof body?.usuario === "string" ? body.usuario.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!usuario || !password) {
    return NextResponse.json(
      { error: "Ingresa usuario y contraseña" },
      { status: 400 }
    );
  }

  const user = await prisma.usuarios.findUnique({
    where: { usuario },
    include: { roles: true },
  });

  if (!user || !user.estado) {
    return NextResponse.json(
      { error: "Usuario o contraseña incorrectos" },
      { status: 401 }
    );
  }

  const passwordOk = await bcrypt.compare(password, user.password);
  if (!passwordOk) {
    return NextResponse.json(
      { error: "Usuario o contraseña incorrectos" },
      { status: 401 }
    );
  }

  const token = await createSessionToken({
    sub: String(user.id_usuario),
    usuario: user.usuario,
    nombre: user.nombre,
    apellido: user.apellido,
    rol: user.roles.nombre,
    id_rol: user.id_rol,
  });

  const response = NextResponse.json({
    ok: true,
    rol: user.roles.nombre,
    redirect: `/dashboard/${user.roles.nombre === "VENDEDOR" ? "vendedor" : "administrador"}`,
  });

  response.cookies.set({
    name: "session",
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}