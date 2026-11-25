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

import { PUT } from "@/app/api/inventario/[id]/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "3", usuario: "mlopez", nombre: "María", apellido: "López", rol: "VENDEDOR", id_rol: 2 };
const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("Módulo Inventario", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Inventario-01", () => {
    it("PUT /api/inventario/[id] deriva ENTRADA o SALIDA del signo de la diferencia y omite el registro si no hay cambio", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.inventario.findUnique.mockResolvedValue({ id_producto: 1, stock_actual: 50, stock_minimo: 10 });
      mocks.prisma.inventario.update.mockResolvedValue({
        id_producto: 1,
        stock_actual: 65,
        productos: { id_producto: 1, nombre: "Cemento Portland" },
      });

      // Rama A (L50): dif = 65 - 50 = +15 -> ENTRADA
      const resA = await PUT(jsonRequest(`${BASE}/api/inventario/1`, "PUT", { stock_actual: 65 }), params("1"));
      expect((await leerJson(resA)).ok).toBe(true);
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledWith({
        data: {
          id_producto: 1,
          id_usuario: 3,
          tipo_movimiento: "ENTRADA",
          cantidad: 15,
          motivo: "Ajuste manual de stock",
        },
      });

      // Rama B (L50): dif = 20 - 50 = -30 -> SALIDA con valor absoluto
      vi.clearAllMocks();
      mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.inventario.findUnique.mockResolvedValue({ id_producto: 1, stock_actual: 50 });
      mocks.prisma.inventario.update.mockResolvedValue({ id_producto: 1, stock_actual: 20 });

      await PUT(jsonRequest(`${BASE}/api/inventario/1`, "PUT", { stock_actual: 20 }), params("1"));
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledWith({
        data: {
          id_producto: 1,
          id_usuario: 3,
          tipo_movimiento: "SALIDA",
          cantidad: 30,
          motivo: "Ajuste manual de stock",
        },
      });

      // Rama C (L45): dif = 0 -> actualiza inventario sin generar movimiento
      vi.clearAllMocks();
      mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.inventario.findUnique.mockResolvedValue({ id_producto: 1, stock_actual: 50 });
      mocks.prisma.inventario.update.mockResolvedValue({ id_producto: 1, stock_actual: 50 });

      await PUT(jsonRequest(`${BASE}/api/inventario/1`, "PUT", { stock_actual: 50 }), params("1"));
      expect(mocks.prisma.inventario.update).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.movimientos_inventario.create).not.toHaveBeenCalled();
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Inventario-01", () => {
    it("PUT /api/inventario/[id] con cuerpo vacío responde 400 y no consulta ni modifica el inventario", async () => {
      mocks.getSession.mockResolvedValue(SESION);

      const res = await PUT(jsonRequest(`${BASE}/api/inventario/1`, "PUT", {}), params("1"));
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe("No hay datos para actualizar");
      expect(mocks.prisma.inventario.findUnique).not.toHaveBeenCalled();
      expect(mocks.prisma.inventario.update).not.toHaveBeenCalled();
    });
  });
});
