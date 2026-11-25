import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard } from "../components/StatCard";

const dinero = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
});

export default async function VendedorDashboardPage() {
  const session = await getSession();

  const startOfDay = new Date(new Date().setHours(0, 0, 0, 0));

  const [
    ventasHoy,
    ingresoHoy,
    totalVentas,
    totalClientes,
    totalProductos,
  ] = await Promise.all([
    prisma.ventas.count({ where: { fecha_venta: { gte: startOfDay } } }),
    prisma.ventas.aggregate({
      _sum: { total: true },
      where: { fecha_venta: { gte: startOfDay } },
    }),
    prisma.ventas.count(),
    prisma.clientes.count(),
    prisma.productos.count({ where: { estado: true } }),
  ]);

  const stockBajoRaw = await prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count
    FROM inventario i
    JOIN productos p ON p.id_producto = i.id_producto
    WHERE p.estado = true AND i.stock_actual <= i.stock_minimo
  `;

  const ultimasVentas = await prisma.ventas.findMany({
    orderBy: { fecha_venta: "desc" },
    take: 5,
    include: { clientes: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hola, {session?.nombre}
        </h1>
        <p className="text-sm text-gray-500">Panel de ventas del día</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Ventas de hoy" value={ventasHoy} />
        <StatCard
          label="Ingresos de hoy"
          value={dinero.format(Number(ingresoHoy._sum.total ?? 0))}
        />
        <StatCard label="Ventas totales" value={totalVentas} />
        <StatCard label="Clientes" value={totalClientes} />
        <StatCard label="Productos activos" value={totalProductos} hint={`${stockBajoRaw[0]?.count ?? 0} con stock bajo`} />
      </div>

      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Últimas ventas
        </h2>
        {ultimasVentas.length === 0 ? (
          <p className="text-sm text-gray-400">Aún no hay ventas registradas.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {ultimasVentas.map((v) => (
              <li key={v.id_venta} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {v.clientes ? `${v.clientes.nombre} ${v.clientes.apellido ?? ""}` : "Cliente ocasional"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(v.fecha_venta).toLocaleString("es")}
                  </p>
                </div>
                <span className="text-sm font-bold text-gray-900">
                  {dinero.format(Number(v.total))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}