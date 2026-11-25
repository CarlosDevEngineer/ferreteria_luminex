"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { dinero, fecha } from "@/lib/format";
import { Badge } from "../../components/Table";
import { Select } from "../../components/ui";
import { ModalDetalleCompra } from "./ModalDetalleCompra";
import { NuevaCompraForm } from "./NuevaCompraForm";
import type { CompraDTO, ProveedorOption, ProductoCompraOption } from "./types";

export function ComprasClient({
  compras,
  proveedores,
  productos,
}: {
  compras: CompraDTO[];
  proveedores: ProveedorOption[];
  productos: ProductoCompraOption[];
}) {
  const router = useRouter();
  const [idProveedor, setIdProveedor] = useState("");
  const [detalle, setDetalle] = useState<CompraDTO | null>(null);

  const filtradas = useMemo(
    () => (idProveedor ? compras.filter((c) => c.proveedor.id_proveedor === Number(idProveedor)) : compras),
    [compras, idProveedor]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Proveedor</label>
          <Select value={idProveedor} onChange={(e) => setIdProveedor(e.target.value)} className="w-auto">
            <option value="">Todos</option>
            {proveedores.map((p) => (
              <option key={p.id_proveedor} value={p.id_proveedor}>
                {p.razon_social}
              </option>
            ))}
          </Select>
        </div>
        <div className="ml-auto">
          <NuevaCompraForm proveedores={proveedores} productos={productos} onDone={() => router.refresh()} />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["N°", "Fecha", "Proveedor", "Registró", "Productos", "Total", "Estado", ""].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtradas.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  Sin compras registradas.
                </td>
              </tr>
            ) : (
              filtradas.map((c) => (
                <tr key={c.id_compra} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {c.numero_factura ?? `C-${c.id_compra}`}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{fecha.format(new Date(c.fecha_compra))}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{c.proveedor.razon_social}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.usuario.nombre} {c.usuario.apellido}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.detalle.length} ítems</td>
                  <td className="px-4 py-3 font-bold text-gray-900">{dinero.format(c.total)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.estado === "REGISTRADA" ? "green" : "amber"}>{c.estado}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setDetalle(c)}
                      className="cursor-pointer rounded-lg bg-blue-100 px-3 py-1 text-sm text-blue-600 transition-colors hover:bg-blue-200"
                    >
                      Ver Detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detalle && <ModalDetalleCompra compra={detalle} onClose={() => setDetalle(null)} />}
    </div>
  );
}