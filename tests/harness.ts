import { expect, vi } from "vitest";

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
};

export const SESSION_ADMIN = {
  sub: "1",
  usuario: "admin",
  nombre: "Ana",
  apellido: "Torres",
  rol: "ADMINISTRADOR",
  id_rol: 1,
};

export const SESSION_VENDEDOR = {
  sub: "7",
  usuario: "jramirez",
  nombre: "Juan",
  apellido: "Ramírez",
  rol: "VENDEDOR",
  id_rol: 2,
};

export function createHarness() {
  const model = (): ModelMock => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  });

  const prisma = {
    usuarios: model(),
    roles: model(),
    clientes: model(),
    proveedores: model(),
    productos: model(),
    categorias: model(),
    inventario: model(),
    movimientos_inventario: model(),
    ventas: model(),
    compras: model(),
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  };

  prisma.$transaction.mockImplementation(async (cb: (tx: typeof prisma) => unknown) => cb(prisma));

  return { prisma };
}

export function jsonRequest(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function getRequest(url: string) {
  return new Request(url, { method: "GET" });
}

export async function leerJson(res: Response) {
  return (await res.json()) as Record<string, unknown>;
}

export function mockSession(getSession: ReturnType<typeof vi.fn>, session: unknown) {
  getSession.mockResolvedValue(session);
  return session;
}

export { expect, vi };
