import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
    $executeRaw: vi.fn(),
  };
  return { prisma, getSession: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));

import { POST } from "@/app/api/ventas/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "7", usuario: "jramirez", nombre: "Juan", apellido: "Ramírez", rol: "VENDEDOR", id_rol: 2 };

describe("Módulo Ventas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-15T10:30:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Ventas-01", () => {
    it("POST /api/ventas genera el correlativo FV-AAAA-000001 y acota el descuento de línea al importe base", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.clientes.findUnique.mockResolvedValue({ id_cliente: 30, nombre: "Luis", apellido: "Mamani" });
      mocks.prisma.productos.findMany.mockResolvedValue([
        {
          id_producto: 1,
          nombre: "Cemento Portland",
          estado: true,
          precio_venta: 45,
          inventario: { id_producto: 1, stock_actual: 100, stock_minimo: 10 },
        },
      ]);
      mocks.prisma.ventas.count.mockResolvedValue(0);
      mocks.prisma.ventas.create.mockResolvedValue({ id_venta: 55, numero_factura: "FV-2026-000001" });
      mocks.prisma.inventario.update.mockResolvedValue({});
      mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

      const res = await POST(
        jsonRequest(`${BASE}/api/ventas`, "POST", {
          id_cliente: 30,
          items: [{ id_producto: 1, cantidad: 2, descuento: 20 }],
          metodo_pago: "TARJETA",
        })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(201);
      expect(body.ok).toBe(true);

      // Camino L158-163: prefijo por anio + count + 1 con padStart(6), ejecutado
      // dentro de la transaccion y precedido por el lock consultivo.
      expect(mocks.prisma.ventas.count).toHaveBeenCalledWith({
        where: { numero_factura: { startsWith: "FV-2026-" } },
      });
      expect(mocks.prisma.$executeRaw).toHaveBeenCalledTimes(1);
      // El lock se toma ANTES del conteo: sin esta ordenacion dos ventas
      // concurrentes podrian leer el mismo numero.
      expect(mocks.prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.prisma.ventas.count.mock.invocationCallOrder[0]
      );
      // Y el conteo ocurre dentro de la transaccion, antes del INSERT.
      expect(mocks.prisma.ventas.count.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.prisma.ventas.create.mock.invocationCallOrder[0]
      );

      const data = mocks.prisma.ventas.create.mock.calls[0][0].data;
      expect(data.numero_factura).toBe("FV-2026-000001");
      // Camino L165-178: base = 2 * 45 = 90 ; descuento = min(20, 90) = 20 ; subtotal = 70
      expect(data.detalle_venta.create).toEqual([
        { id_producto: 1, cantidad: 2, precio_unitario: 45, descuento: 20, subtotal: 70 },
      ]);
      expect(data.subtotal).toBe(70);
      expect(data.descuento).toBe(0); // sin descuento global
      expect(data.total).toBe(70);
      expect(data.metodo_pago).toBe("TARJETA");
      expect(data.id_usuario).toBe(7);

      // Camino L205-221: descuento de stock y movimiento SALIDA
      expect(mocks.prisma.inventario.update).toHaveBeenCalledWith({
        where: { id_producto: 1 },
        data: { stock_actual: { decrement: 2 }, fecha_actualizacion: expect.any(Date) },
      });
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledWith({
        data: {
          id_producto: 1,
          id_usuario: 7,
          tipo_movimiento: "SALIDA",
          cantidad: 2,
          motivo: "Venta FV-2026-000001",
        },
      });
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Ventas-01", () => {
    it("POST /api/ventas con cantidad mayor al stock disponible responde 400 y no registra la venta", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.clientes.findUnique.mockResolvedValue({ id_cliente: 30, nombre: "Luis" });
      mocks.prisma.productos.findMany.mockResolvedValue([
        {
          id_producto: 1,
          nombre: "Cemento Portland",
          estado: true,
          precio_venta: 45,
          inventario: { id_producto: 1, stock_actual: 3, stock_minimo: 10 },
        },
      ]);

      const res = await POST(
        jsonRequest(`${BASE}/api/ventas`, "POST", {
          id_cliente: 30,
          items: [{ id_producto: 1, cantidad: 10 }],
        })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe('Stock insuficiente de "Cemento Portland" (disponible: 3)');
      expect(mocks.prisma.ventas.count).not.toHaveBeenCalled();
      expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
      expect(mocks.prisma.inventario.update).not.toHaveBeenCalled();
    });
  });
});
