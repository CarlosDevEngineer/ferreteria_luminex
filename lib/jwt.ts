import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";

export type Session = {
  sub: string;
  usuario: string;
  nombre: string;
  apellido: string;
  rol: string;
  id_rol: number;
};

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret");

export async function createSessionToken(session: Omit<Session, "sub"> & { sub: string }) {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secret);
}

export async function verifySessionToken(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as Session;
  } catch {
    return null;
  }
}