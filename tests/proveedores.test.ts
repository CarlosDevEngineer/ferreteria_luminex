import { beforeEach, describe, expect, it, vi } from "vitest";

import { getRequest, jsonRequest, leerJson } from "./harness";

const mocks = vi.hoisted(() => {
  const model = () => ({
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
  };
  return { prisma, getSession: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));

import { POST } from "@/app/api/proveedores/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "1", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };

describe("Módulo Proveedores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Proveedores-01", () => {
    it("POST /api/proveedores normaliza la razón social con trim y convierte vacíos en null", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.proveedores.create.mockResolvedValue({ id_proveedor: 4 });

      const res = await POST(
        jsonRequest(`${BASE}/api/proveedores`, "POST", {
          razon_social: "   Aceros del Norte S.A.   ",
          contacto: "",
          nit: " 1234567 ",
          telefono: null,
          correo: "   ",
          direccion: "",
        })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(201);
      expect(body.ok).toBe(true);
      expect(mocks.prisma.proveedores.create).toHaveBeenCalledTimes(1);

      const arg = mocks.prisma.proveedores.create.mock.calls[0][0].data;

      // asStr() aplica trim (lib/api.ts L37-39)
      expect(arg.razon_social).toBe("Aceros del Norte S.A.");
      // asStr(x) || null  -> cadena vacia normalizada a null
      expect(arg.contacto).toBeNull();
      expect(arg.correo).toBeNull();
      expect(arg.direccion).toBeNull();
      expect(arg.nit).toBe("1234567");
      expect(arg.telefono).toBeNull();
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Proveedores-01", () => {
    it("GET /api/proveedores sin cookie de sesión responde 401 y no consulta la base de datos", async () => {
      mocks.getSession.mockResolvedValue(null);

      const res = await GET_PUB();
      const body = await leerJson(res);

      expect(res.status).toBe(401);
      expect(body.error).toBe("No autorizado");
      expect(mocks.prisma.proveedores.findMany).not.toHaveBeenCalled();
    });
  });
});

async function GET_PUB() {
  const mod = await import("@/app/api/proveedores/route");
  return mod.GET(getRequest(`${BASE}/api/proveedores`));
}
