import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { asStr, requireSession } from "@/lib/api";

export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const url = new URL(request.url);
  const q = asStr(url.searchParams.get("q"));

  const proveedores = await prisma.proveedores.findMany({
    where: q
      ? {
          OR: [
            { razon_social: { contains: q, mode: "insensitive" } },
            { nit: { contains: q, mode: "insensitive" } },
            { contacto: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    include: { _count: { select: { compras: true } } },
    orderBy: { razon_social: "asc" },
  });

  return NextResponse.json({ proveedores });
}

export async function POST(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const razonSocial = asStr(body?.razon_social);

  if (!razonSocial) {
    return NextResponse.json({ error: "La razón social es obligatoria" }, { status: 400 });
  }

  const proveedor = await prisma.proveedores.create({
    data: {
      razon_social: razonSocial,
      contacto: asStr(body?.contacto) || null,
      nit: asStr(body?.nit) || null,
      telefono: asStr(body?.telefono) || null,
      correo: asStr(body?.correo) || null,
      direccion: asStr(body?.direccion) || null,
    },
  });

  return NextResponse.json({ ok: true, proveedor }, { status: 201 });
}