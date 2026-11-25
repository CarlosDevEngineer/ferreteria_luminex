import { beforeEach, describe, expect, it, vi } from "vitest";

import { jsonRequest, leerJson } from "./harness";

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

import { GET, POST } from "@/app/api/clientes/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "1", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };

describe("Módulo Clientes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Clientes-01", () => {
    it("whereCliente() construye el OR de 4 ramas y aplica modo insensible salvo telefono", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.clientes.findMany.mockResolvedValue([]);

      // Rama 1 (L8): q vacio -> where vacio, sin clausula OR
      await GET(new Request(`${BASE}/api/clientes`, { method: "GET" }));
      const whereVacio = mocks.prisma.clientes.findMany.mock.calls[0][0].where;
      expect(whereVacio).toEqual({});

      // Rama 2 (L9-16): q con contenido -> 4 alternativas OR
      mocks.prisma.clientes.findMany.mockClear();
      await GET(new Request(`${BASE}/api/clientes?q=%20123%20`, { method: "GET" }));
      const arg = mocks.prisma.clientes.findMany.mock.calls[0][0];

      expect(arg.where.OR).toHaveLength(4);
      expect(arg.where.OR[0]).toEqual({ nombre: { contains: "123", mode: "insensitive" } });
      expect(arg.where.OR[1]).toEqual({ apellido: { contains: "123", mode: "insensitive" } });
      expect(arg.where.OR[2]).toEqual({ ci_nit: { contains: "123", mode: "insensitive" } });
      expect(arg.where.OR[3]).toEqual({ telefono: { contains: "123" } });
      expect(arg.orderBy).toEqual({ nombre: "asc" });
      expect(arg.include).toEqual({ _count: { select: { ventas: true } } });
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Clientes-01", () => {
    it("POST /api/clientes sin nombre responde 400 y no persiste", async () => {
      mocks.getSession.mockResolvedValue(SESION);

      const res = await POST(
        jsonRequest(`${BASE}/api/clientes`, "POST", {
          nombre: "   ",
          apellido: "Pérez",
          ci_nit: "1234567",
        })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe("El nombre es obligatorio");
      expect(mocks.prisma.clientes.create).not.toHaveBeenCalled();
    });
  });
});
