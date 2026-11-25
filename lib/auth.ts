import "server-only";

import { cookies } from "next/headers";
import { verifySessionToken } from "@/lib/jwt";
import type { Session } from "@/lib/jwt";

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;
  return verifySessionToken(token);
}