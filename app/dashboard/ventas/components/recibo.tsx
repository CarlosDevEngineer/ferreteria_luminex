"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { dinero, fecha } from "@/lib/format";
import { Icon } from "../../components/icons";
import { Button } from "../../components/ui";
import type { ReciboData, VentaCreadaDTO, VentaDTO } from "./types";

const SEPARADOR = "border-t border-dashed border-gray-400";

const sinSuscripcion = () => () => {};
const enCliente = () => true;
const enServidor = () => false;

function useMontado() {
  return useSyncExternalStore(sinSuscripcion, enCliente, enServidor);
}

export function reciboDesdeVenta(v: VentaDTO): ReciboData {
  return {
    numero: v.numero_factura ?? `V-${v.id_venta}`,
    tipo_comprobante: v.tipo_comprobante ?? "FACTURA",
    fecha: fecha.format(new Date(v.fecha_venta)),
    cliente: v.cliente ? `${v.cliente.nombre} ${v.cliente.apellido ?? ""}`.trim() : null,
    ci_nit: v.cliente?.ci_nit ?? null,
    telefono: v.cliente?.telefono ?? null,
    usuario: `${v.usuario.nombre} ${v.usuario.apellido}`,
    metodo_pago: v.metodo_pago,
    estado: v.estado,
    subtotal: v.subtotal,
    descuento: v.descuento,
    total: v.total,
    observaciones: v.observaciones,
    detalle: v.detalle.map((d) => ({
      cantidad: d.cantidad,
      precio_unitario: d.precio_unitario,
      descuento: d.descuento,
      subtotal: d.subtotal,
      codigo: d.producto.codigo,
      producto: d.producto.nombre,
    })),
  };
}

export function reciboDesdeRespuesta(v: VentaCreadaDTO): ReciboData {
  return {
    numero: v.numero_factura ?? `V-${v.id_venta}`,
    tipo_comprobante: v.tipo_comprobante ?? "FACTURA",
    fecha: fecha.format(new Date(v.fecha_venta)),
    cliente: v.clientes ? `${v.clientes.nombre} ${v.clientes.apellido ?? ""}`.trim() : null,
    ci_nit: v.clientes?.ci_nit ?? null,
    telefono: v.clientes?.telefono ?? null,
    usuario: `${v.usuarios.nombre} ${v.usuarios.apellido}`,
    metodo_pago: v.metodo_pago,
    estado: v.estado,
    subtotal: Number(v.subtotal),
    descuento: Number(v.descuento),
    total: Number(v.total),
    observaciones: v.observaciones,
    detalle: v.detalle_venta.map((d) => ({
      cantidad: d.cantidad,
      precio_unitario: Number(d.precio_unitario),
      descuento: Number(d.descuento),
      subtotal: Number(d.subtotal),
      codigo: d.productos.codigo,
      producto: d.productos.nombre,
    })),
  };
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-gray-500">{etiqueta}</span>
      <span className="text-right font-medium">{valor}</span>
    </div>
  );
}

export function ReciboVenta({ data }: { data: ReciboData }) {
  return (
    <div className="recibo bg-white px-4 py-5 text-[11px] leading-snug text-gray-900">
      <div className="text-center">
        <p className="font-mono text-sm font-bold tracking-wide">FERRETERÍA LUMINEX</p>
        <p className="font-mono text-[10px] tracking-widest text-gray-600">ELECTRO CABLE</p>
        <p className="mt-0.5 font-mono text-[10px] text-gray-500">Oruro — Bolivia</p>
      </div>

      <div className={`mt-3 pt-2 text-center font-mono text-[10px] uppercase ${SEPARADOR}`}>
        <p className="font-bold">{data.tipo_comprobante}</p>
        <p className="text-sm font-bold">{data.numero}</p>
        <p className="text-gray-600">{data.fecha}</p>
      </div>

      <div className={`mt-2 space-y-0.5 pt-2 font-mono ${SEPARADOR}`}>
        <Dato etiqueta="Cliente" valor={data.cliente ?? "Cliente ocasional"} />
        {data.ci_nit && <Dato etiqueta="CI/NIT" valor={data.ci_nit} />}
        {data.telefono && <Dato etiqueta="Teléfono" valor={data.telefono} />}
        <Dato etiqueta="Atendió" valor={data.usuario} />
      </div>

      <table className="mt-2 w-full pt-2 text-left font-mono">
        <thead>
          <tr className={`text-[10px] uppercase text-gray-500 ${SEPARADOR}`}>
            <th className="py-1 font-normal">Cant.</th>
            <th className="py-1 font-normal">Descripción</th>
            <th className="py-1 text-right font-normal">Importe</th>
          </tr>
        </thead>
        <tbody>
          {data.detalle.map((l, i) => (
            <tr key={`${l.codigo}-${i}`} className="align-top">
              <td className="py-1 pr-1">{l.cantidad}</td>
              <td className="py-1 pr-1">
                <span className="block">{l.producto}</span>
                <span className="block text-[10px] text-gray-500">
                  {l.codigo} · {dinero.format(l.precio_unitario)} c/u
                </span>
              </td>
              <td className="py-1 text-right whitespace-nowrap">{dinero.format(l.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={`mt-2 space-y-0.5 pt-2 font-mono text-[12px] ${SEPARADOR}`}>
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{dinero.format(data.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Descuento</span>
          <span>-{dinero.format(data.descuento)}</span>
        </div>
        <div className="mt-1 flex justify-between border-t border-gray-900 pt-1 text-sm font-bold">
          <span>TOTAL</span>
          <span>{dinero.format(data.total)}</span>
        </div>
      </div>

      <div className={`mt-2 space-y-0.5 pt-2 font-mono text-[10px] ${SEPARADOR}`}>
        <Dato etiqueta="Pago" valor={data.metodo_pago} />
        <Dato etiqueta="Estado" valor={data.estado} />
        {data.observaciones && <p className="text-gray-600">Obs: {data.observaciones}</p>}
      </div>

      <p className={`pt-3 text-center font-mono text-[10px] text-gray-500 ${SEPARADOR}`}>
        ¡Gracias por su compra!
        <br />
        Conserve este comprobante
      </p>
    </div>
  );
}

export function ModalRecibo({
  data,
  onClose,
  onNueva,
}: {
  data: ReciboData;
  onClose: () => void;
  onNueva?: () => void;
}) {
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

  return createPortal(
    <div className="recibo-root fixed inset-0 z-50 overflow-y-auto bg-black/50 print:bg-white">
      <div className="flex min-h-full justify-center px-4 py-6 print:py-0">
        <div className="recibo-panel my-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl print:max-w-none print:rounded-none print:shadow-none">
          <div className="recibo-cabecera print:hidden flex items-center justify-between gap-3 bg-gray-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <Icon name="reportes" className="h-5 w-5 text-white" />
              <h2 className="text-lg font-bold text-white">Recibo de venta</h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            >
              <Icon name="cerrar" className="h-5 w-5" />
            </button>
          </div>

          <div className="flex justify-center bg-gray-50 p-6 print:bg-white print:p-0">
            <div className="recibo-ticket w-full max-w-xs rounded-xl border border-gray-200 bg-white shadow-lg print:max-w-none print:rounded-none print:border-0 print:shadow-none">
              <ReciboVenta data={data} />
            </div>
          </div>

          <div className="recibo-acciones print:hidden flex flex-col-reverse gap-2 border-t border-gray-200 p-4 sm:flex-row sm:justify-end">
            {onNueva && (
              <Button variant="outline" onClick={onNueva}>
                Registrar otra venta
              </Button>
            )}
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
            <Button onClick={() => window.print()}>Imprimir recibo</Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}