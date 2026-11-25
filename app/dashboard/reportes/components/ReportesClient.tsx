"use client";

import { useRouter } from "next/navigation";

import { dinero, fecha } from "@/lib/format";
import { Button, Select } from "../../components/ui";
import { Badge } from "../../components/Table";
import type { ReporteDatos } from "./types";

const TIPOS = [
  { value: "ventas", label: "Ventas" },
  { value: "compras", label: "Compras" },
  { value: "inventario", label: "Inventario" },
] as const;

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

function inicioDeMes() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function usarFiltros(tipo: string, desde: string, hasta: string) {
  const params = new URLSearchParams({ tipo });
  if (tipo !== "inventario" && desde) params.set("desde", desde);
  if (tipo !== "inventario" && hasta) params.set("hasta", hasta);
  return params;
}

function CabeceraImpresion({ titulo, rango }: { titulo: string; rango: string }) {
  return (
    <div className="mb-4 hidden border-b-2 border-gray-900 pb-3 print:block">
      <p className="text-lg font-bold text-gray-900">Ferretería LUMINEX ELECTRO CABLE</p>
      <p className="text-sm text-gray-600">{titulo}</p>
      <p className="text-xs text-gray-500">{rango}</p>
    </div>
  );
}

function ResumenTarjetas({ d }: { d: ReporteDatos }) {
  if (d.tipo === "ventas" && d.resumenVentas) {
    const r = d.resumenVentas;
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { k: "Ventas", v: String(r.cantidad) },
          { k: "Ingresos", v: dinero.format(r.total) },
          { k: "Ticket promedio", v: dinero.format(r.ticket_promedio) },
          { k: "Unidades vendidas", v: String(r.productos_vendidos) },
          { k: "Descuentos", v: dinero.format(r.descuento) },
          { k: "Método más usado", v: d.porMetodoPago[0]?.metodo ?? "—" },
        ].map((c) => (
          <div key={c.k} className="rounded-2xl bg-white p-4 shadow">
            <p className="text-xs font-medium text-gray-500">{c.k}</p>
            <p className="mt-1 truncate text-lg font-bold text-gray-900">{c.v}</p>
          </div>
        ))}
      </div>
    );
  }

  if (d.tipo === "compras" && d.resumenCompras) {
    const r = d.resumenCompras;
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { k: "Compras", v: String(r.cantidad) },
          { k: "Invertido", v: dinero.format(r.total) },
          { k: "Descuentos", v: dinero.format(r.descuento) },
          { k: "Proveedor principal", v: d.porProveedor[0]?.proveedor ?? "—" },
        ].map((c) => (
          <div key={c.k} className="rounded-2xl bg-white p-4 shadow">
            <p className="text-xs font-medium text-gray-500">{c.k}</p>
            <p className="mt-1 truncate text-lg font-bold text-gray-900">{c.v}</p>
          </div>
        ))}
      </div>
    );
  }

  if (d.tipo === "inventario" && d.resumenInventario) {
    const r = d.resumenInventario;
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { k: "Productos", v: String(r.productos) },
          { k: "Unidades", v: String(r.unidades) },
          { k: "Valor a costo", v: dinero.format(r.valor_costo) },
          { k: "Valor a venta", v: dinero.format(r.valor_venta) },
          { k: "Utilidad potencial", v: dinero.format(r.utilidad_potencial) },
          { k: "Con stock bajo", v: String(r.stock_bajo) },
        ].map((c) => (
          <div key={c.k} className="rounded-2xl bg-white p-4 shadow">
            <p className="text-xs font-medium text-gray-500">{c.k}</p>
            <p className="mt-1 truncate text-lg font-bold text-gray-900">{c.v}</p>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

function TablaResumen({
  titulo,
  columnas,
  filas,
  vacio,
}: {
  titulo: string;
  columnas: string[];
  filas: (string | number)[][];
  vacio: string;
}) {
  if (filas.length === 0) return null;
  return (
    <section className="rounded-2xl bg-white shadow">
      <h3 className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">{titulo}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {columnas.map((c) => (
                <th key={c} className="px-4 py-2 font-semibold text-white">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filas.map((f, i) => (
              <tr key={i} className="hover:bg-gray-50">
                {f.map((celda, j) => (
                  <td key={j} className={`px-4 py-2 ${j === 0 ? "font-medium text-gray-900" : "text-gray-600"}`}>
                    {celda}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sr-only">{vacio}</p>
    </section>
  );
}

export function ReportesClient({ d }: { d: ReporteDatos }) {
  const router = useRouter();

  const irA = (params: URLSearchParams) => {
    router.push(`/dashboard/reportes?${params.toString()}`);
  };

  const titulos: Record<string, string> = {
    ventas: "Reporte de ventas",
    compras: "Reporte de compras",
    inventario: "Reporte de inventario",
  };
  const rango = d.tipo === "inventario" ? "Estado actual de existencias" : `Del ${d.desde} al ${d.hasta}`;

  const enlaceCSV = `/api/reportes?${usarFiltros(d.tipo, d.desde, d.hasta).toString()}&formato=csv`;

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Reporte</label>
          <Select
            defaultValue={d.tipo}
            onChange={(e) => irA(new URLSearchParams({ tipo: e.target.value }))}
            className="w-auto"
          >
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </div>

        {d.tipo !== "inventario" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Desde</label>
              <input
                type="date"
                defaultValue={d.desde || inicioDeMes()}
                onChange={(e) => irA(usarFiltros(d.tipo, e.target.value, d.hasta))}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Hasta</label>
              <input
                type="date"
                defaultValue={d.hasta || hoyISO()}
                onChange={(e) => irA(usarFiltros(d.tipo, d.desde, e.target.value))}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
              />
            </div>
          </>
        )}

        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            Imprimir
          </Button>
          <a
            href={enlaceCSV}
            className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-900"
          >
            Descargar CSV
          </a>
        </div>
      </div>

      <CabeceraImpresion titulo={titulos[d.tipo]} rango={rango} />

      <div className="print:hidden">
        <ResumenTarjetas d={d} />
      </div>

      {d.tipo === "ventas" && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <TablaResumen
              titulo="Ventas por día"
              columnas={["Fecha", "Ventas", "Total"]}
              filas={d.porDia.map((f) => [f.dia, f.cantidad, dinero.format(f.total)])}
              vacio="Sin ventas en el periodo"
            />
            <TablaResumen
              titulo="Métodos de pago"
              columnas={["Método", "Ventas", "Total"]}
              filas={d.porMetodoPago.map((f) => [f.metodo, f.cantidad, dinero.format(f.total)])}
              vacio="Sin datos"
            />
            <TablaResumen
              titulo="Productos más vendidos"
              columnas={["Código", "Producto", "Unidades", "Total"]}
              filas={d.porProducto.map((f) => [f.codigo, f.producto, f.cantidad, dinero.format(f.total)])}
              vacio="Sin datos"
            />
            <TablaResumen
              titulo="Desempeño por vendedor"
              columnas={["Vendedor", "Ventas", "Total"]}
              filas={d.porVendedor.map((f) => [f.vendedor, f.cantidad, dinero.format(f.total)])}
              vacio="Sin datos"
            />
          </div>

          <section className="rounded-2xl bg-white shadow">
            <h3 className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">
              Detalle de ventas
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="tabla-cabecera bg-gray-800">
                    {["Factura", "Fecha", "Cliente", "Vendedor", "Pago", "Ítems", "Total"].map((h) => (
                      <th key={h} className="px-4 py-2 font-semibold text-white">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {d.ventas.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                        No hay ventas en el periodo seleccionado.
                      </td>
                    </tr>
                  ) : (
                    d.ventas.map((v) => (
                      <tr key={v.numero_factura} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-mono text-xs text-gray-500">
                          {v.numero_factura ?? "—"}
                        </td>
                        <td className="px-4 py-2 text-gray-600">{fecha.format(new Date(v.fecha_venta))}</td>
                        <td className="px-4 py-2 font-medium text-gray-900">{v.cliente}</td>
                        <td className="px-4 py-2 text-gray-600">{v.usuario}</td>
                        <td className="px-4 py-2 text-gray-600">{v.metodo_pago}</td>
                        <td className="px-4 py-2 text-gray-600">{v.items}</td>
                        <td className="px-4 py-2 font-bold text-gray-900">{dinero.format(v.total)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {d.tipo === "compras" && (
        <>
          <TablaResumen
            titulo="Compras por proveedor"
            columnas={["Proveedor", "Compras", "Total"]}
            filas={d.porProveedor.map((f) => [f.proveedor, f.compras, dinero.format(f.total)])}
            vacio="Sin compras en el periodo"
          />

          <section className="rounded-2xl bg-white shadow">
            <h3 className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">
              Detalle de compras
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="tabla-cabecera bg-gray-800">
                    {["Factura", "Fecha", "Proveedor", "Registró", "Ítems", "Total"].map((h) => (
                      <th key={h} className="px-4 py-2 font-semibold text-white">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {d.compras.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                        No hay compras en el periodo seleccionado.
                      </td>
                    </tr>
                  ) : (
                    d.compras.map((c) => (
                      <tr key={c.numero_factura} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-mono text-xs text-gray-500">
                          {c.numero_factura ?? "—"}
                        </td>
                        <td className="px-4 py-2 text-gray-600">{fecha.format(new Date(c.fecha_compra))}</td>
                        <td className="px-4 py-2 font-medium text-gray-900">{c.proveedor}</td>
                        <td className="px-4 py-2 text-gray-600">{c.usuario}</td>
                        <td className="px-4 py-2 text-gray-600">{c.items}</td>
                        <td className="px-4 py-2 font-bold text-gray-900">{dinero.format(c.total)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {d.tipo === "inventario" && (
        <section className="rounded-2xl bg-white shadow">
          <h3 className="border-b border-gray-200 px-4 py-3 text-sm font-bold text-gray-900">
            Existencias valorizadas
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="tabla-cabecera bg-gray-800">
                  {["Código", "Producto", "Unidad", "Stock", "Mínimo", "P. compra", "P. venta", "Valor", "Situación"].map((h) => (
                    <th key={h} className="px-4 py-2 font-semibold text-white">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {d.productos.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                      No hay productos activos registrados.
                    </td>
                  </tr>
                ) : (
                  d.productos.map((p) => (
                    <tr key={p.codigo} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-mono text-xs text-gray-500">{p.codigo}</td>
                      <td className="px-4 py-2 font-medium text-gray-900">{p.nombre}</td>
                      <td className="px-4 py-2 text-gray-600">{p.unidad_medida}</td>
                      <td className="px-4 py-2 text-gray-600">{p.stock_actual}</td>
                      <td className="px-4 py-2 text-gray-600">{p.stock_minimo}</td>
                      <td className="px-4 py-2 text-gray-600">{dinero.format(p.precio_compra)}</td>
                      <td className="px-4 py-2 text-gray-600">{dinero.format(p.precio_venta)}</td>
                      <td className="px-4 py-2 font-semibold text-gray-900">{dinero.format(p.valor)}</td>
                      <td className="px-4 py-2">
                        <Badge tone={p.bajo ? "red" : "green"}>{p.bajo ? "Stock bajo" : "OK"}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
