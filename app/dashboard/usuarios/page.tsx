import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { UsuariosTable } from "./components/UsuariosTable";
import type { UsuarioDTO, RolDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const [usuarios, roles] = await Promise.all([
    prisma.usuarios.findMany({ include: { roles: true }, orderBy: { nombre: "asc" } }),
    prisma.roles.findMany({ orderBy: { id_rol: "asc" } }),
  ]);

  const data: UsuarioDTO[] = usuarios.map((u) => ({
    id_usuario: u.id_usuario,
    nombre: u.nombre,
    apellido: u.apellido,
    usuario: u.usuario,
    telefono: u.telefono,
    correo: u.correo,
    estado: u.estado,
    rol: { id_rol: u.roles.id_rol, nombre: u.roles.nombre },
  }));

  const rolesOpt: RolDTO[] = roles.map((r) => ({
    id_rol: r.id_rol,
    nombre: r.nombre,
    descripcion: r.descripcion,
  }));

  return (
    <>
      <PageHeader title="Usuarios" subtitle="Da de alta, modifica y desactiva cuentas del sistema" />
      <UsuariosTable usuarios={data} roles={rolesOpt} />
    </>
  );
}