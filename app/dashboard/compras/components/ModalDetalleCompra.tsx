"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { dinero, fecha } from "@/lib/format";
import { Icon } from "../../components/icons";
import { Badge } from "../../components/Table";
import { Button } from "../../components/ui";
import type { CompraDTO } from "./types";

const sinSuscripcion = () => () => {};
const enCliente = () => true;
const enServidor = () => false;

function useMontado() {
  return useSyncExternalStore(sinSuscripcion, enCliente, enServidor);
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium uppercase tracking-wide text-gray-500">{etiqueta}</span>
      <span className="text-sm font-semibold text-gray-800">{valor}</span>
    </div>
  );
}

export function ModalDetalleCompra({ compra, onClose }: { compra: CompraDTO; onClose: () => void }) {
  const montado = useMontado();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.dataset.recibo = "1";
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      delete document.body.dataset.recibo;
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!montado) return null;

  const numero = compra.numero_factura ?? `C-${compra.id_compra}`;

  return createPortal(
    <div className="recibo-root fixed inset-0 z-50 overflow-y-auto bg-black/50 print:bg-white">
      <div className="flex min-h-full justify-center px-4 py-6 print:py-0">
        <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl print:max-w-none print:rounded-none print:shadow-none">
          <div className="flex items-center justify-between gap-3 bg-gray-800 px-5 py-4 print:hidden">
            <div className="flex items-center gap-2">
              <Icon name="compras" className="h-5 w-5 text-white" />
              <h2 className="text-lg font-bold text-white">Detalle de compra {numero}</h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            >
              <Icon name="cerrar" className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col gap-4 p-5 print:p-0">
            <div className="mb-4 hidden border-b-2 border-gray-900 pb-3 print:block">
              <h1 className="text-lg font-black">FERRETERÍA LUMINEX — ELECTRO CABLE</h1>
              <p className="text-xs">Oruro — Bolivia</p>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-gray-50 p-4 print:bg-white">
              <Dato etiqueta="N° factura" valor={numero} />
              <Dato etiqueta="Fecha" valor={fecha.format(new Date(compra.fecha_compra))} />
              <Dato etiqueta="Proveedor" valor={compra.proveedor.razon_social} />
              <Dato etiqueta="Registró" valor={`${compra.usuario.nombre} ${compra.usuario.apellido}`} />
              <Dato etiqueta="Comprobante" valor={compra.tipo_comprobante ?? "FACTURA"} />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Estado</span>
                <Badge tone={compra.estado === "REGISTRADA" ? "green" : "amber"}>{compra.estado}</Badge>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="tabla-cabecera bg-gray-800">
                    <th className="px-4 py-3 font-semibold text-white">Producto</th>
                    <th className="px-4 py-3 font-semibold text-white">Cantidad</th>
                    <th className="px-4 py-3 font-semibold text-white">Precio unitario</th>
                    <th className="px-4 py-3 text-right font-semibold text-white">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {compra.detalle.map((d) => (
                    <tr key={d.id_detalle_compra} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {d.producto.nombre} <span className="font-mono text-gray-400">({d.producto.codigo})</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{d.cantidad}</td>
                      <td className="px-4 py-3 text-gray-600">{dinero.format(d.precio_unitario)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{dinero.format(d.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {compra.observaciones && (
              <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">Obs: {compra.observaciones}</p>
            )}

            <div className="flex flex-col gap-1 rounded-2xl bg-gray-800 p-4 text-white print:bg-white print:text-gray-900">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{dinero.format(compra.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Descuento</span>
                <span>-{dinero.format(compra.descuento)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-white/20 pt-2 text-base font-bold print:border-gray-300">
                <span>TOTAL</span>
                <span>{dinero.format(compra.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-gray-200 p-4 sm:flex-row sm:justify-end print:hidden">
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
            <Button onClick={() => window.print()}>Imprimir</Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}