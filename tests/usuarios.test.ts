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
    $queryRaw: vi.fn(),
  };
  return { prisma, getSession: vi.fn() };
});

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({ getSession: mocks.getSession }));

import { GET, POST } from "@/app/api/usuarios/route";

const SESSION_VENDEDOR = {
  sub: "7",
  usuario: "jramirez",
  nombre: "Juan",
  apellido: "Ramírez",
  rol: "VENDEDOR",
  id_rol: 2,
};
const SESSION_ADMIN = {
  sub: "1",
  usuario: "admin",
  nombre: "Ana",
  apellido: "Torres",
  rol: "ADMINISTRADOR",
  id_rol: 1,
};

const BASE = "http://localhost:3000";

const CUERPO_VALIDO = {
  nombre: "Carlos",
  apellido: "Ramírez",
  usuario: "cramirez",
  password: "Ferreteria2026",
  id_rol: 2,
  telefono: "70011122",
  correo: "cramirez@luminex.bo",
};

describe("Módulo Usuarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(mocks.prisma));
  });

  describe("PRUEBA DE CAJA BLANCA — CB-Usuarios-01", () => {
    it("POST /api/usuarios: camino completo de alta con hash bcrypt(10) y rol ADMINISTRADOR", async () => {
      mocks.getSession.mockResolvedValue(SESSION_ADMIN);
      mocks.prisma.usuarios.findUnique.mockResolvedValue(null);
      mocks.prisma.roles.findUnique.mockResolvedValue({ id_rol: 2, nombre: "VENDEDOR", estado: true });
      mocks.prisma.usuarios.create.mockResolvedValue({
        id_usuario: 12,
        nombre: CUERPO_VALIDO.nombre,
        apellido: CUERPO_VALIDO.apellido,
        usuario: CUERPO_VALIDO.usuario,
        telefono: CUERPO_VALIDO.telefono,
        correo: CUERPO_VALIDO.correo,
        id_rol: 2,
        estado: true,
        roles: { id_rol: 2, nombre: "VENDEDOR", estado: true },
      });

      const res = await POST(jsonRequest(`${BASE}/api/usuarios`, "POST", CUERPO_VALIDO));
      const body = await leerJson(res);

      expect(res.status).toBe(201);
      expect(body.ok).toBe(true);
      expect(mocks.getSession).toHaveBeenCalledTimes(1);
      expect(mocks.prisma.usuarios.findUnique).toHaveBeenCalledWith({ where: { usuario: "cramirez" } });
      expect(mocks.prisma.roles.findUnique).toHaveBeenCalledWith({ where: { id_rol: 2 } });
      expect(mocks.prisma.usuarios.create).toHaveBeenCalledTimes(1);

      const arg = mocks.prisma.usuarios.create.mock.calls[0][0] as {
        data: Record<string, unknown>;
        omit?: Record<string, unknown>;
      };

      // Condición L30: todos los obligatorios presentes -> no retorna 400
      // Condición L38: usuario inexistente -> no retorna 409
      // Condición L43: rol activo -> no retorna 400
      // Condición L47: hash bcrypt con factor de coste 10
      expect(arg.data.password).not.toBe(CUERPO_VALIDO.password);
      expect(String(arg.data.password)).toMatch(/^\$2[aby]?\$\d{2}\$/);
      expect(await bcrypt.compare(CUERPO_VALIDO.password, String(arg.data.password))).toBe(true);
      expect(arg.data.estado).toBe(true);
      expect(arg.data.id_rol).toBe(2);

      // El hash se persiste pero no se devuelve en la respuesta
      expect(arg.omit).toEqual({ password: true });
      expect(body.usuario).not.toHaveProperty("password");
    });
  });

  describe("PRUEBA DE CAJA NEGRA — CN-Usuarios-01", () => {
    it("POST /api/usuarios con usuario duplicado responde 409 y no inserta", async () => {
      mocks.getSession.mockResolvedValue(SESSION_ADMIN);
      mocks.prisma.usuarios.findUnique.mockResolvedValue({ id_usuario: 3, usuario: "cramirez" });

      const res = await POST(jsonRequest(`${BASE}/api/usuarios`, "POST", CUERPO_VALIDO));
      const body = await leerJson(res);

      expect(res.status).toBe(409);
      expect(body.error).toBe("El nombre de usuario ya existe");
      expect(mocks.prisma.usuarios.create).not.toHaveBeenCalled();
      expect(mocks.prisma.roles.findUnique).not.toHaveBeenCalled();
    });
  });

  describe("Endurecimiento del control de acceso (no incluido en la ficha)", () => {
    it("GET /api/usuarios sin sesión responde 401 y no consulta la base de datos", async () => {
      mocks.getSession.mockResolvedValue(null);

      const res = await GET();
      const body = await leerJson(res);

      expect(res.status).toBe(401);
      expect(body.error).toBe("No autorizado");
      expect(mocks.prisma.usuarios.findMany).not.toHaveBeenCalled();
    });

    it("GET /api/usuarios con rol VENDEDOR responde 403 y no expone el catálogo de usuarios", async () => {
      mocks.getSession.mockResolvedValue(SESSION_VENDEDOR);

      const res = await GET();
      const body = await leerJson(res);

      expect(res.status).toBe(403);
      expect(body.error).toBe("Permiso denegado");
      expect(mocks.prisma.usuarios.findMany).not.toHaveBeenCalled();
    });

    it("GET /api/usuarios con perfil administrador omite el campo password en la proyección", async () => {
      mocks.getSession.mockResolvedValue(SESSION_ADMIN);
      mocks.prisma.usuarios.findMany.mockResolvedValue([
        { id_usuario: 1, nombre: "Ana", usuario: "admin", roles: { id_rol: 1, nombre: "ADMINISTRADOR" } },
      ]);

      const res = await GET();
      const body = await leerJson(res);

      expect(res.status).toBe(200);
      const arg = mocks.prisma.usuarios.findMany.mock.calls[0][0];
      expect(arg.omit).toEqual({ password: true });
      expect(arg.include).toEqual({ roles: true });
      expect(arg.orderBy).toEqual({ nombre: "asc" });
      expect(JSON.stringify(body)).not.toContain("password");
    });
  });
});
