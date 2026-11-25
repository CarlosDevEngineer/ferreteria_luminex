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

import { POST } from "@/app/api/compras/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "1", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };

const ITEMS = [
  { id_producto: 1, cantidad: 10, precio_unitario: 25 },
  { id_producto: 2, cantidad: 4, precio_unitario: 50 },
];

describe("Módulo Compras", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Compras-01", () => {
    it("POST /api/compras satura el descuento global al subtotal y no genera total negativo", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 3, razon_social: "Aceros del Norte S.A.", estado: true });
      mocks.prisma.productos.findMany.mockResolvedValue([
        { id_producto: 1, nombre: "Cemento", inventario: { id_producto: 1, stock_actual: 20 } },
        { id_producto: 2, nombre: "Arena", inventario: { id_producto: 2, stock_actual: 5 } },
      ]);
      mocks.prisma.compras.create.mockResolvedValue({ id_compra: 20 });
      mocks.prisma.inventario.update.mockResolvedValue({});
      mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

      // Descuento 1000 muy superior al subtotal calculado (450)
      const res = await POST(
        jsonRequest(`${BASE}/api/compras`, "POST", {
          id_proveedor: 3,
          items: ITEMS,
          descuento: 1000,
          numero_factura: "0001-0012",
        })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(201);
      const data = mocks.prisma.compras.create.mock.calls[0][0].data;

      // Camino L96-105: base = cantidad * precio_unitario por linea
      expect(data.detalle_compra.create).toEqual([
        { id_producto: 1, cantidad: 10, precio_unitario: 25, subtotal: 250 },
        { id_producto: 2, cantidad: 4, precio_unitario: 50, subtotal: 200 },
      ]);
      // Camino L107-109
      expect(data.subtotal).toBe(450);
      expect(data.descuento).toBe(450); // Math.min(1000, 450)
      expect(data.total).toBe(0); // Math.max(0, 450 - 450)
      expect(body.ok).toBe(true);

      // Camino L131-158: incremento de stock y movimiento ENTRADA por cada item
      expect(mocks.prisma.inventario.update).toHaveBeenCalledTimes(2);
      expect(mocks.prisma.inventario.update).toHaveBeenNthCalledWith(1, {
        where: { id_producto: 1 },
        data: { stock_actual: { increment: 10 }, fecha_actualizacion: expect.any(Date) },
      });
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledTimes(2);
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenNthCalledWith(1, {
        data: { id_producto: 1, id_usuario: 1, tipo_movimiento: "ENTRADA", cantidad: 10, motivo: "Compra a proveedor" },
      });
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Compras-01", () => {
    it("POST /api/compras con la lista items vacía responde 400 y no abre transacción", async () => {
      mocks.getSession.mockResolvedValue(SESION);

      const res = await POST(
        jsonRequest(`${BASE}/api/compras`, "POST", { id_proveedor: 3, items: [], descuento: 0 })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe("Agrega al menos un producto a la compra");
      expect(mocks.prisma.proveedores.findUnique).not.toHaveBeenCalled();
      expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
    });
  });
});
