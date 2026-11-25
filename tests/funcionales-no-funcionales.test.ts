import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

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

import { GET as getUsuarios, POST as postUsuario } from "@/app/api/usuarios/route";
import { GET as getClientes, POST as postCliente } from "@/app/api/clientes/route";
import { GET as getProveedores, POST as postProveedor } from "@/app/api/proveedores/route";
import { GET as getProductos, POST as postProducto } from "@/app/api/productos/route";
import { POST as postCompra } from "@/app/api/compras/route";

const BASE = "http://localhost:3000";
const SESION = { sub: "1", usuario: "admin", nombre: "Ana", apellido: "Torres", rol: "ADMINISTRADOR", id_rol: 1 };
const VENDEDOR = { sub: "7", usuario: "jramirez", nombre: "Juan", apellido: "Ramírez", rol: "VENDEDOR", id_rol: 2 };

describe("Pruebas funcionales (caja negra)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  it("CF-Usuarios-01: alta completa responde 201, guarda la contraseña hasheada y nunca la devuelve", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.usuarios.findUnique.mockResolvedValue(null);
    mocks.prisma.roles.findUnique.mockResolvedValue({ id_rol: 2, nombre: "VENDEDOR", estado: true });
    mocks.prisma.usuarios.create.mockResolvedValue({ id_usuario: 12, usuario: "cramirez" });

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

    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    const arg = mocks.prisma.usuarios.create.mock.calls[0][0];
    expect(await bcrypt.compare("Ferreteria2026", String(arg.data.password))).toBe(true);
    expect(arg.data.estado).toBe(true);
    expect(JSON.stringify(body)).not.toContain("password");
  });

  it("CF-Clientes-01: crea el cliente y normaliza los campos vacíos a null (201)", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.clientes.create.mockResolvedValue({ id_cliente: 9 });

    const res = await postCliente(
      jsonRequest(`${BASE}/api/clientes`, "POST", {
        nombre: "  Rosa  ",
        telefono: "",
        correo: "rosa@luminex.bo",
        ci_nit: "   ",
      })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    const data = mocks.prisma.clientes.create.mock.calls[0][0].data;
    expect(data.nombre).toBe("Rosa");
    expect(data.telefono).toBeNull();
    expect(data.ci_nit).toBeNull();
    expect(data.correo).toBe("rosa@luminex.bo");
  });

  it("CF-Proveedores-01: la búsqueda q filtra razon_social, nit y contacto sin distinguir mayúsculas", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.proveedores.findMany.mockResolvedValue([{ id_proveedor: 3 }]);

    const res = await getProveedores(new Request(`${BASE}/api/proveedores?q=Ferro`, { method: "GET" }));
    const body = await leerJson(res);

    expect(res.status).toBe(200);
    expect(Array.isArray(body.proveedores)).toBe(true);
    const arg = mocks.prisma.proveedores.findMany.mock.calls[0][0];
    expect(arg.where.OR).toHaveLength(3);
    expect(arg.where.OR[0]).toEqual({ razon_social: { contains: "Ferro", mode: "insensitive" } });
    expect(arg.where.OR[1]).toEqual({ nit: { contains: "Ferro", mode: "insensitive" } });
    expect(arg.where.OR[2]).toEqual({ contacto: { contains: "Ferro", mode: "insensitive" } });
  });

  it("CF-Productos-01: los filtros q, categoría y estado se combinan en la consulta", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.productos.findMany.mockResolvedValue([]);

    await getProductos(new Request(`${BASE}/api/productos?q=mart&categoria=3&estado=1`, { method: "GET" }));

    const arg = mocks.prisma.productos.findMany.mock.calls[0][0];
    expect(arg.where.OR).toHaveLength(3);
    expect(arg.where.OR[0]).toEqual({ codigo: { contains: "mart", mode: "insensitive" } });
    expect(arg.where.id_categoria).toBe(3);
    expect(arg.where.estado).toBe(true);
    expect(arg.orderBy).toEqual({ nombre: "asc" });
  });

  it("CF-Compras-01: devuelve 201 con subtotal, descuento limitado y total coherentes", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 9, estado: true });
    mocks.prisma.productos.findMany.mockResolvedValue([{ id_producto: 1, inventario: { stock_actual: 5 } }]);
    mocks.prisma.compras.create.mockResolvedValue({ id_compra: 21 });
    mocks.prisma.inventario.update.mockResolvedValue({});
    mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

    const res = await postCompra(
      jsonRequest(`${BASE}/api/compras`, "POST", {
        id_proveedor: 9,
        descuento: 30,
        items: [{ id_producto: 1, cantidad: 10, precio_unitario: 25 }],
      })
    );
    const body = await leerJson(res);

    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    const data = mocks.prisma.compras.create.mock.calls[0][0].data;
    expect(data.subtotal).toBe(250);
    expect(data.descuento).toBe(30);
    expect(data.total).toBe(220);
    expect(data.detalle_compra.create).toHaveLength(1);
  });
});

describe("Pruebas no funcionales (seguridad y rendimiento)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  it("CNF-Seguridad-01: sin sesión, GET /api/usuarios responde 401 y no consulta la base de datos", async () => {
    mocks.getSession.mockResolvedValue(null);

    const res = await getUsuarios();
    const body = await leerJson(res);

    expect(res.status).toBe(401);
    expect(body.error).toBe("No autorizado");
    expect(mocks.prisma.usuarios.findMany).not.toHaveBeenCalled();
  });

  it("CNF-Seguridad-02: con rol VENDEDOR, GET /api/usuarios responde 403 (control de acceso por rol)", async () => {
    mocks.getSession.mockResolvedValue(VENDEDOR);

    const res = await getUsuarios();
    const body = await leerJson(res);

    expect(res.status).toBe(403);
    expect(body.error).toBe("Permiso denegado");
    expect(mocks.prisma.usuarios.findMany).not.toHaveBeenCalled();
  });

  it("CNF-Seguridad-03: la contraseña se almacena con bcrypt coste 10 y jamás aparece en la respuesta", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.usuarios.findUnique.mockResolvedValue(null);
    mocks.prisma.roles.findUnique.mockResolvedValue({ id_rol: 2, estado: true });
    mocks.prisma.usuarios.create.mockResolvedValue({ id_usuario: 15 });

    const res = await postUsuario(
      jsonRequest(`${BASE}/api/usuarios`, "POST", {
        nombre: "Lucía",
        apellido: "Mendoza",
        usuario: "lmendoza",
        password: "Secreto2026",
        id_rol: 2,
      })
    );
    const texto = await res.text();

    expect(texto).not.toContain("Secreto2026");
    expect(texto).not.toContain("password");
    const arg = mocks.prisma.usuarios.create.mock.calls[0][0];
    expect(String(arg.data.password)).toMatch(/^\$2[aby]\$10\$/);
  });

  it("CNF-Rendimiento-01: POST /api/compras con 2 ítems responde en menos de 250 ms", async () => {
    mocks.getSession.mockResolvedValue(SESION);
    mocks.prisma.proveedores.findUnique.mockResolvedValue({ id_proveedor: 9, estado: true });
    mocks.prisma.productos.findMany.mockResolvedValue([
      { id_producto: 1, inventario: { stock_actual: 5 } },
      { id_producto: 2, inventario: { stock_actual: 2 } },
    ]);
    mocks.prisma.compras.create.mockResolvedValue({ id_compra: 30 });
    mocks.prisma.inventario.update.mockResolvedValue({});
    mocks.prisma.movimientos_inventario.create.mockResolvedValue({});

    const t0 = performance.now();
    const res = await postCompra(
      jsonRequest(`${BASE}/api/compras`, "POST", {
        id_proveedor: 9,
        items: [
          { id_producto: 1, cantidad: 4, precio_unitario: 50 },
          { id_producto: 2, cantidad: 2, precio_unitario: 120.5 },
        ],
      })
    );
    const ms = performance.now() - t0;

    expect(res.status).toBe(201);
    expect(ms).toBeLessThan(250);
  });
});
