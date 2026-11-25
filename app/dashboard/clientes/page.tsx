import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { ClientesTable } from "./components/ClientesTable";
import type { ClienteDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const clientes = await prisma.clientes.findMany({
    include: { _count: { select: { ventas: true } } },
    orderBy: { nombre: "asc" },
  });

  const data: ClienteDTO[] = clientes.map((c) => ({
    id_cliente: c.id_cliente,
    nombre: c.nombre,
    apellido: c.apellido,
    ci_nit: c.ci_nit,
    telefono: c.telefono,
    correo: c.correo,
    direccion: c.direccion,
    estado: c.estado,
    ventas: c._count.ventas,
  }));

  return (
    <>
      <PageHeader title="Clientes" subtitle="Administra tus clientes; también puedes registrarlos al hacer una venta" />
      <ClientesTable clientes={data} />
    </>
  );
}