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

import { POST as postUsuario } from "@/app/api/usuarios/route";
import { POST as postCliente } from "@/app/api/clientes/route";
import { GET as getProveedor } from "@/app/api/proveedores/route";
import { POST as postProducto } from "@/app/api/productos/route";
import { POST as postCompra } from "@/app/api/compras/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "1", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };

describe("5 pruebas de caja blanca", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  it("CB-Usuarios-01: POST sin campos obligatorios toma la rama de validación (400) y no persiste", async () => {
    mocks.getSession.mockResolvedValue(SESION);

    const res = await postUsuario(
      jsonRequest(`${BASE}/api/usuarios`, "POST", { nombre: "Carlos", apellido: "", usuario: "", password: "", id_rol: 0 })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(400);
    expect(body.error).toBe("Nombre, apellido, usuario, contraseña y rol son obligatorios");
    expect(mocks.prisma.usuarios.findUnique).not.toHaveBeenCalled();
    expect(mocks.prisma.usuarios.create).not.toHaveBeenCalled();
  });

  it("CB-Clientes-01: POST sin nombre toma la rama `if (!nombre)` (400) y no llama a create", async () => {
    mocks.getSession.mockResolvedValue(SESION);

    const res = await postCliente(
      jsonRequest(`${BASE}/api/clientes`, "POST", { apellido: "Pérez", ci_nit: "1234567" })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(400);
    expect(body.error).toBe("El nombre es obligatorio");
    expect(mocks.prisma.clientes.create).not.toHaveBeenCalled();
  });

  it("CB-Proveedores-01: GET con q vacío recorre la rama falsa del ternario (where = {})", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.proveedores.findMany.mockResolvedValue([]);

    await getProveedor(new Request(`${BASE}/api/proveedores?q=%20%20`, { method: "GET" }));

    const arg = mocks.prisma.proveedores.findMany.mock.calls[0][0];
    expect(arg.where).toEqual({});
    expect(arg.orderBy).toEqual({ razon_social: "asc" });
    expect(arg.include).toEqual({ _count: { select: { compras: true } } });
  });

  it("CB-Productos-01: POST con stock_actual > 0 ejecuta la rama del movimiento ENTRADA inicial", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 1, nombre: "Herramientas", estado: true });
    mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 4, razon_social: "Distribuidora Sur", estado: true });
    mocks.prisma.productos.findUnique.mockResolvedValue(null);
    mocks.prisma.productos.create.mockResolvedValue({ id_producto: 55 });
    mocks.prisma.inventario.create.mockResolvedValue({});
    mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

    const res = await postProducto(
      jsonRequest(`${BASE}/api/productos`, "POST", {
        id_categoria: 1,
        id_proveedor: 4,
        codigo: "MART-001",
        nombre: "Martillo",
        unidad_medida: "UND",
        stock_minimo: 5,
        stock_actual: 20,
        ubicacion: "A-1",
      })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(mocks.prisma.inventario.create).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledTimes(1);

    const mov = mocks.prisma.movimientos_inventario.create.mock.calls[0][0].data;
    expect(mov.tipo_movimiento).toBe("ENTRADA");
    expect(mov.cantidad).toBe(20);
    expect(mov.motivo).toBe("Registro inicial de producto");
    expect(mov.id_usuario).toBe(1);
  });

  it("CB-Compras-01: POST calcula subtotal, limita el descuento al subtotal y actualiza stock", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 9, razon_social: "Distrib. Andina", estado: true });
    mocks.prisma.productos.findMany.mockResolvedValue([
      { id_producto: 1, inventario: { id_producto: 1, stock_actual: 10 } },
      { id_producto: 2, inventario: null },
    ]);
    mocks.prisma.compras.create.mockResolvedValue({ id_compra: 77 });
    mocks.prisma.inventario.update.mockResolvedValue({});
    mocks.prisma.inventario.create.mockResolvedValue({});
    mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

    const res = await postCompra(
      jsonRequest(`${BASE}/api/compras`, "POST", {
        id_proveedor: 9,
        descuento: 500,
        items: [
          { id_producto: 1, cantidad: 4, precio_unitario: 25 },
          { id_producto: 2, cantidad: 3, precio_unitario: 100 },
        ],
      })
    );
    await leerJson(res);

    expect(res.status).toBe(201);

    const data = mocks.prisma.compras.create.mock.calls[0][0].data;
    expect(data.subtotal).toBe(4 * 25 + 3 * 100); // 400
    expect(data.descuento).toBe(400); // Math.min(500, 400) -> nunca excede el subtotal
    expect(data.total).toBe(0); // Math.max(0, 400 - 400)
    expect(data.detalle_compra.create).toHaveLength(2);

    // Inventario: producto con stock incrementa, producto sin inventario lo crea
    expect(mocks.prisma.inventario.update).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.inventario.update.mock.calls[0][0].data.stock_actual).toEqual({ increment: 4 });
    expect(mocks.prisma.inventario.create).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.movimientos_inventario.create).toHaveBeenCalledTimes(2);
  });
});
