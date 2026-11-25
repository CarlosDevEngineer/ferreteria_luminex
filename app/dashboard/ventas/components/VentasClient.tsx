"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { dinero, fecha } from "@/lib/format";
import { Badge } from "../../components/Table";
import { Select } from "../../components/ui";
import { NuevaVentaForm } from "./NuevaVentaForm";
import { ModalRecibo, reciboDesdeVenta } from "./recibo";
import type { VentaDTO, ClienteOption, ProductoOption, ReciboData } from "./types";

export function VentasClient({
  ventas,
  clientes,
  productos,
}: {
  ventas: VentaDTO[];
  clientes: ClienteOption[];
  productos: ProductoOption[];
}) {
  const router = useRouter();
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [idProducto, setIdProducto] = useState("");
  const [recibo, setRecibo] = useState<ReciboData | null>(null);

  const filtradas = useMemo(() => {
    return ventas.filter((v) => {
      if (desde) {
        const day = new Date(v.fecha_venta);
        const start = new Date(desde);
        start.setHours(0, 0, 0, 0);
        if (day < start) return false;
      }
      if (hasta) {
        const day = new Date(v.fecha_venta);
        const end = new Date(hasta);
        end.setHours(23, 59, 59, 999);
        if (day > end) return false;
      }
      if (idCliente && String(v.cliente?.id_cliente) !== idCliente && !(v.cliente === null && idCliente === "NULL"))
        return false;
      if (idProducto && !v.detalle.some((d) => d.producto.id_producto === Number(idProducto))) return false;
      return true;
    });
  }, [ventas, desde, hasta, idCliente, idProducto]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Desde</label>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Hasta</label>
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Cliente</label>
            <Select value={idCliente} onChange={(e) => setIdCliente(e.target.value)} className="w-auto">
              <option value="">Todos</option>
              <option value="NULL">Cliente ocasional</option>
              {clientes.map((c) => (
                <option key={c.id_cliente} value={c.id_cliente}>
                  {c.nombre} {c.apellido ?? ""}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Producto</label>
            <Select value={idProducto} onChange={(e) => setIdProducto(e.target.value)} className="w-auto">
              <option value="">Todos</option>
              {productos.map((p) => (
                <option key={p.id_producto} value={p.id_producto}>
                  {p.nombre}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <NuevaVentaForm clientes={clientes} productos={productos} onDone={() => router.refresh()} />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full whitespace-nowrap text-left">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["N° Factura", "Fecha", "Cliente", "Vendedor", "Pago", "Productos", "Total", "Estado", ""].map((h) => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold uppercase text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filtradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-8 text-center text-gray-400">
                  Sin ventas que coincidan con los filtros.
                </td>
              </tr>
            ) : (
              filtradas.map((v) => (
                <tr key={v.id_venta} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-mono text-sm text-gray-800">{v.numero_factura ?? `V-${v.id_venta}`}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{fecha.format(new Date(v.fecha_venta))}</td>
                  <td className="px-6 py-4 text-sm text-gray-800">
                    {v.cliente ? `${v.cliente.nombre} ${v.cliente.apellido ?? ""}` : "Cliente ocasional"}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {v.usuario.nombre} {v.usuario.apellido}
                  </td>
                  <td className="px-6 py-4">
                    <Badge tone={v.metodo_pago === "EFECTIVO" ? "green" : v.metodo_pago === "TRANSFERENCIA" ? "slate" : "amber"}>
                      {v.metodo_pago}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{v.detalle.length} ítems</td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-green-600">{dinero.format(v.total)}</p>
                    {v.descuento > 0 && <p className="text-xs text-red-600">-{dinero.format(v.descuento)}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <Badge tone={v.estado === "REGISTRADA" ? "green" : "red"}>{v.estado}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setRecibo(reciboDesdeVenta(v))}
                      className="cursor-pointer rounded-lg bg-blue-100 px-3 py-1 text-sm text-blue-600 transition-colors hover:bg-blue-200"
                    >
                      Ver Recibo
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {recibo && <ModalRecibo data={recibo} onClose={() => setRecibo(null)} />}
    </div>
  );
}