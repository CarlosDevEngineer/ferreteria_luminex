import { prisma } from "@/lib/prisma";
import { PageHeader } from "../components/Table";
import { ProveedoresTable } from "./components/ProveedoresTable";
import type { ProveedorDTO } from "./components/types";

export const dynamic = "force-dynamic";

export default async function ProveedoresPage() {
  const proveedores = await prisma.proveedores.findMany({
    include: { _count: { select: { compras: true } } },
    orderBy: { razon_social: "asc" },
  });

  const data: ProveedorDTO[] = proveedores.map((p) => ({
    id_proveedor: p.id_proveedor,
    razon_social: p.razon_social,
    contacto: p.contacto,
    nit: p.nit,
    telefono: p.telefono,
    correo: p.correo,
    direccion: p.direccion,
    estado: p.estado,
    compras: p._count.compras,
  }));

  return (
    <>
      <PageHeader title="Proveedores" subtitle="Administra la información de tus proveedores" />
      <ProveedoresTable proveedores={data} />
    </>
  );
}