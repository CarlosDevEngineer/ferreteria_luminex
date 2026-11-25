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

import { POST } from "@/app/api/productos/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "5", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };

const CUERPO = {
  id_categoria: 2,
  id_proveedor: 3,
  codigo: "PRD-001",
  nombre: "Cemento Portland",
  descripcion: "Cemento de uso general 50 kg",
  unidad_medida: "Bolsa",
  precio_compra: 32.5,
  precio_venta: 45,
  stock_minimo: 10,
  stock_actual: 50,
  ubicacion: "Estante A-1",
};

describe("Módulo Productos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Productos-01", () => {
    it("POST /api/productos: la rama stock_actual > 0 registra movimiento ENTRADA dentro de la transacción", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 2, nombre: "Construcción", estado: true });
      mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 3, razon_social: "Proveedor QA", estado: true });
      mocks.prisma.productos.findUnique.mockResolvedValue(null);
      mocks.prisma.productos.create.mockResolvedValue({ id_producto: 101, ...CUERPO });
      mocks.prisma.inventario.create.mockResolvedValue({ id_producto: 101 });
      mocks.prisma.movimientos_inventario.create.mockResolvedValue({ id_movimiento: 1 });

      const res = await POST(jsonRequest(`${BASE}/api/productos`, "POST", CUERPO));
      const body = await leerJson(res);

      expect(res.status).toBe(201);
      expect(body.ok).toBe(true);
      expect(mocks.prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.productos.create).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.inventario.create).toHaveBeenCalledTimes(1);
      // Condicion L103: stock_actual = 50 > 0  =>  se crea el movimiento inicial
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledWith({
        data: {
          id_producto: 101,
          id_usuario: 5,
          tipo_movimiento: "ENTRADA",
          cantidad: 50,
          motivo: "Registro inicial de producto",
        },
      });

      const invArg = mocks.prisma.inventario.create.mock.calls[0][0].data;
      expect(invArg).toEqual({ id_producto: 101, stock_actual: 50, stock_minimo: 10, ubicacion: "Estante A-1" });

      // Contraste de la rama: stock_actual = 0 no genera movimiento
      vi.clearAllMocks();
      mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 2, nombre: "Construcción", estado: true });
      mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 3, razon_social: "Proveedor QA", estado: true });
      mocks.prisma.productos.findUnique.mockResolvedValue(null);
      mocks.prisma.productos.create.mockResolvedValue({ id_producto: 102, ...CUERPO, stock_actual: 0 });
      mocks.prisma.inventario.create.mockResolvedValue({ id_producto: 102 });

      const res2 = await POST(jsonRequest(`${BASE}/api/productos`, "POST", { ...CUERPO, stock_actual: 0 }));
      expect(res2.status).toBe(201);
      expect(mocks.prisma.movimientos_inventario.create).not.toHaveBeenCalled();
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Productos-01", () => {
    it("POST /api/productos con código duplicado responde 409 y no crea producto ni inventario", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 2, nombre: "Construcción", estado: true });
      mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 3, razon_social: "Proveedor QA", estado: true });
      mocks.prisma.productos.findUnique.mockResolvedValue({ id_producto: 101, codigo: "PRD-001" });

      const res = await POST(jsonRequest(`${BASE}/api/productos`, "POST", CUERPO));
      const body = await leerJson(res);

      expect(res.status).toBe(409);
      expect(body.error).toBe("El código de producto ya existe");
      expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
      expect(mocks.prisma.productos.create).not.toHaveBeenCalled();
      expect(mocks.prisma.inventario.create).not.toHaveBeenCalled();
    });

    it("POST /api/productos sin proveedor responde 400 y no crea producto", async () => {
      mocks.getSession.mockResolvedValue(SESION);

      const res = await POST(
        jsonRequest(`${BASE}/api/productos`, "POST", { ...CUERPO, id_proveedor: undefined })
      );
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe("Categoría, proveedor, código, nombre y unidad de medida son obligatorios");
      expect(mocks.prisma.productos.create).not.toHaveBeenCalled();
      expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
    });

    it("POST /api/productos con proveedor inactivo responde 400", async () => {
      mocks.getSession.mockResolvedValue(SESION);
      mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 2, nombre: "Construcción", estado: true });
      mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 3, razon_social: "Proveedor QA", estado: false });

      const res = await POST(jsonRequest(`${BASE}/api/productos`, "POST", CUERPO));
      const body = await leerJson(res);

      expect(res.status).toBe(400);
      expect(body.error).toBe("Proveedor inválido");
      expect(mocks.prisma.productos.create).not.toHaveBeenCalled();
    });
  });
});
