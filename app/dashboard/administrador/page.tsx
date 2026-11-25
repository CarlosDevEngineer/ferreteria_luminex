import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard } from "../components/StatCard";

const dinero = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
});

export default async function AdminDashboardPage() {
  const session = await getSession();

  const [
    totalProductos,
    totalVentas,
    totalCompras,
    totalClientes,
    totalUsuarios,
    totalProveedores,
    usuariosActivos,
    ventasHoy,
    ingresoTotal,
  ] = await Promise.all([
    prisma.productos.count(),
    prisma.ventas.count(),
    prisma.compras.count(),
    prisma.clientes.count(),
    prisma.usuarios.count(),
    prisma.proveedores.count(),
    prisma.usuarios.count({ where: { estado: true } }),
    prisma.ventas.count({
      where: {
        fecha_venta: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    }),
    prisma.ventas.aggregate({ _sum: { total: true } }),
  ]);

  const stockBajoRaw = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count
    FROM inventario i
    JOIN productos p ON p.id_producto = i.id_producto
    WHERE p.estado = true AND i.stock_actual <= i.stock_minimo
  `;
  const stockBajo = Number(stockBajoRaw[0]?.count ?? 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Hola, {session?.nombre}
          </h1>
          <p className="text-sm text-gray-500">
            Resumen general de la ferretería
          </p>
        </div>
        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
          {usuariosActivos} usuarios activos
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Ingresos por ventas" value={dinero.format(Number(ingresoTotal._sum.total ?? 0))} />
        <StatCard label="Ventas registradas" value={totalVentas} hint={`${ventasHoy} hoy`} />
        <StatCard label="Compras registradas" value={totalCompras} />
        <StatCard label="Productos" value={totalProductos} hint={`${stockBajo} con stock bajo`} />
        <StatCard label="Clientes" value={totalClientes} />
        <StatCard label="Proveedores" value={totalProveedores} />
        <StatCard label="Usuarios del sistema" value={totalUsuarios} />
        <div className="rounded-2xl bg-gray-800 p-5 text-white shadow">
          <p className="text-sm font-medium text-white/70">Módulos disponibles</p>
          <p className="mt-2 text-3xl font-bold">10</p>
          <p className="mt-1 text-xs text-white/60">Acceso total</p>
        </div>
      </div>
    </div>
  );
}