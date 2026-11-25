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

describe("5 pruebas de caja negra", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  it("CN-Usuarios-01: POST con usuario duplicado responde 409 Conflict", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.usuarios.findUnique.mockResolvedValue({ id_usuario: 3, usuario: "cramirez" });

    const res = await postUsuario(
      jsonRequest(`${BASE}/api/usuarios`, "POST", {
        nombre: "Carlos",
        apellido: "Ramírez",
        usuario: "cramirez",
        password: "Ferreteria2026",
        id_rol: 2,
      })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(409);
    expect(body.error).toBe("El nombre de usuario ya existe");
    expect(mocks.prisma.usuarios.create).not.toHaveBeenCalled();
  });

  it("CN-Clientes-01: POST sin nombre responde 400 Bad Request", async () => {
    mocks.getSession.mockResolvedValue(SESION);

    const res = await postCliente(
      jsonRequest(`${BASE}/api/clientes`, "POST", { apellido: "Pérez", ci_nit: "1234567" })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(400);
    expect(body.error).toBe("El nombre es obligatorio");
    expect(mocks.prisma.clientes.create).not.toHaveBeenCalled();
  });

  it("CN-Proveedores-01: GET sin sesión responde 401 Unauthorized", async () => {
    mocks.getSession.mockResolvedValue(null);

    const res = await getProveedor(new Request(`${BASE}/api/proveedores`, { method: "GET" }));
    const body = await leerJson(res);

    expect(res.status).toBe(401);
    expect(body.error).toBe("No autorizado");
    expect(mocks.prisma.proveedores.findMany).not.toHaveBeenCalled();
  });

  it("CN-Productos-01: POST con código de producto duplicado responde 409 Conflict", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.categorias.findUnique.mockResolvedValue({ id_categoria: 1, estado: true });
    mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 4, razon_social: "Distribuidora Sur", estado: true });
    mocks.prisma.productos.findUnique.mockResolvedValue({ id_producto: 7, codigo: "MART-001" });

    const res = await postProducto(
      jsonRequest(`${BASE}/api/productos`, "POST", {
        id_categoria: 1,
        id_proveedor: 4,
        codigo: "MART-001",
        nombre: "Martillo",
        unidad_medida: "UND",
      })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(409);
    expect(body.error).toBe("El código de producto ya existe");
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("CN-Compras-01: POST sin partidas responde 400 Bad Request", async () => {
    mocks.getSession.mockResolvedValue(SESION);

    const res = await postCompra(
      jsonRequest(`${BASE}/api/compras`, "POST", { id_proveedor: 9, items: [], descuento: 0 })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(400);
    expect(body.error).toBe("Agrega al menos un producto a la compra");
    expect(mocks.prisma.proveedores.findUnique).not.toHaveBeenCalled();
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });
});
