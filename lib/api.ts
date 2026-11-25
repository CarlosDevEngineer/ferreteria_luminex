import "server-only";

import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/roles";

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }
  return { session };
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) {
    return { session: null, error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }
  if (!ADMIN_ROLES.includes(session.rol)) {
    return { session, error: NextResponse.json({ error: "Permiso denegado" }, { status: 403 }) };
  }
  return { session, error: null };
}

export function asInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export function asDecimal(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function asStr(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}