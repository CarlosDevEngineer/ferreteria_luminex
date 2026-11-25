"use client";

import { useMemo, useState } from "react";

import { dinero } from "@/lib/format";
import { Button, ErrorMessage, Field, Input, Modal, Select, SuccessMessage } from "../../components/ui";
import type { ProveedorOption, ProductoCompraOption } from "./types";

type CartItem = {
  id_producto: number;
  codigo: string;
  nombre: string;
  unidad_medida: string;
  stock: number;
  cantidad: number;
  precio_unitario: number;
};

export function NuevaCompraForm({
  proveedores,
  productos,
  onDone,
}: {
  proveedores: ProveedorOption[];
  productos: ProductoCompraOption[];
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [idProveedor, setidProveedor] = useState("");
  const [numeroFactura, setNumeroFactura] = useState("");
  const [tipoComprobante, setTipoComprobante] = useState("FACTURA");
  const [observaciones, setObservaciones] = useState("");
  const [descuentoGlobal, setDescuentoGlobal] = useState("0");

  const [prodId, setProdId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [precio, setPrecio] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const NUMEROS = /^-?\d+(\.\d+)?$/;

  function validarCampo(campo: string, valor: string) {
    let mensaje = "";
    if (campo === "idProveedor" && !valor) mensaje = "Selecciona un proveedor";
    if (campo === "numeroFactura") {
      if (valor.length > 50) mensaje = "El N° de factura no puede superar los 50 caracteres";
    }
    if (campo === "observaciones" && valor.length > 250) {
      mensaje = "Las observaciones no pueden superar los 250 caracteres";
    }
    if (campo === "cantidad") {
      if (!/^\d+$/.test(valor.trim())) mensaje = "La cantidad debe ser un número entero";
      else if (Number(valor) < 1) mensaje = "La cantidad debe ser al menos 1";
    }
    if (campo === "precio") {
      if (valor && !NUMEROS.test(valor)) mensaje = "Ingresa un precio válido (ej: 12.50)";
      else if (valor && Number(valor) <= 0) mensaje = "El precio debe ser mayor a 0";
    }
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const lineas = useMemo(
    () => items.map((i) => ({ ...i, importe: i.cantidad * i.precio_unitario })),
    [items]
  );
  const subtotal = useMemo(() => lineas.reduce((acc, l) => acc + l.importe, 0), [lineas]);
  const descuento = Math.min(subtotal, Number(descuentoGlobal) || 0);
  const total = subtotal - descuento;

  function abrir() {
    setOpen(true);
    setError(null);
    setOk(null);
    setidProveedor("");
    setNumeroFactura("");
    setTipoComprobante("FACTURA");
    setObservaciones("");
    setDescuentoGlobal("0");
    setItems([]);
    setProdId("");
    setCantidad("1");
    setPrecio("");
    setErrores({});
  }

  function agregarItem() {
    const fallos = [validarCampo("cantidad", cantidad), validarCampo("precio", precio)];
    if (fallos.some(Boolean)) return;
    const p = productos.find((x) => x.id_producto === Number(prodId));
    if (!p) return setError("Selecciona un producto");
    const cant = Math.max(1, Math.trunc(Number(cantidad) || 0));
    const precioUnitario = Number(precio) > 0 ? Number(precio) : p.precio_compra;

    setItems((prev) => {
      const existente = prev.find((i) => i.id_producto === p.id_producto);
      if (existente) {
        return prev.map((i) =>
          i.id_producto === p.id_producto ? { ...i, cantidad: i.cantidad + cant, precio_unitario: precioUnitario } : i
        );
      }
      return [
        ...prev,
        { id_producto: p.id_producto, codigo: p.codigo, nombre: p.nombre, unidad_medida: p.unidad_medida, stock: p.stock_actual, cantidad: cant, precio_unitario: precioUnitario },
      ];
    });
    setError(null);
    setProdId("");
    setCantidad("1");
    setPrecio("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fallos = [
      validarCampo("idProveedor", idProveedor),
      validarCampo("numeroFactura", numeroFactura),
      validarCampo("observaciones", observaciones),
    ];
    if (fallos.some(Boolean)) return;
    if (lineas.length === 0) return setError("Agrega al menos un producto a la compra");
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      const res = await fetch("/api/compras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_proveedor: Number(idProveedor),
          numero_factura: numeroFactura || undefined,
          tipo_comprobante: tipoComprobante,
          observaciones: observaciones || undefined,
          descuento: descuento,
          items: lineas.map((l) => ({ id_producto: l.id_producto, cantidad: l.cantidad, precio_unitario: l.precio_unitario })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al registrar la compra");
        return;
      }
      setOk("Compra registrada. El stock se actualizó automáticamente.");
      setItems([]);
      setObservaciones("");
      setDescuentoGlobal("0");
      onDone?.();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button onClick={abrir}>+ Nueva compra</Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar compra a proveedor" wide>
        {ok ? (
          <div className="space-y-4">
            <SuccessMessage text={ok} />
            <div className="flex justify-end">
              <Button onClick={() => { setOk(null); setOpen(false); }}>Listo</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <ErrorMessage text={error} />

            <section className="grid gap-3 sm:grid-cols-2">
              <Field label="Proveedor" error={errores.idProveedor}>
                <Select
                  required
                  error={!!errores.idProveedor}
                  value={idProveedor}
                  onChange={(e) => {
                    const valor = e.target.value;
                    setidProveedor(valor);
                    validarCampo("idProveedor", valor);
                  }}
                >
                  <option value="">Selecciona un proveedor…</option>
                  {proveedores.map((p) => (
                    <option key={p.id_proveedor} value={p.id_proveedor}>
                      {p.razon_social}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tipo de comprobante">
                <Select value={tipoComprobante} onChange={(e) => setTipoComprobante(e.target.value)}>
                  <option value="FACTURA">Factura</option>
                  <option value="NOTA DE ENTREGA">Nota de entrega</option>
                  <option value="OTRO">Otro</option>
                </Select>
              </Field>
              <Field label="N° de factura (opcional)" error={errores.numeroFactura}>
                <Input
                  error={!!errores.numeroFactura}
                  value={numeroFactura}
                  onChange={(e) => {
                    const valor = e.target.value;
                    setNumeroFactura(valor);
                    validarCampo("numeroFactura", valor);
                  }}
                />
              </Field>
              <Field label="Observaciones (opcional)" error={errores.observaciones}>
                <Input
                  error={!!errores.observaciones}
                  value={observaciones}
                  onChange={(e) => {
                    const valor = e.target.value;
                    setObservaciones(valor);
                    validarCampo("observaciones", valor);
                  }}
                />
              </Field>
            </section>

            <section>
              <h3 className="mb-2 font-semibold text-gray-800">Productos de la compra</h3>
              <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_90px_120px_auto]">
                <Field label="Producto">
                  <Select required value={prodId} onChange={(e) => setProdId(e.target.value)}>
                    <option value="">Selecciona un producto…</option>
                    {productos.map((p) => (
                      <option key={p.id_producto} value={p.id_producto}>
                        {p.nombre} ({p.codigo}) — compra {dinero.format(p.precio_compra)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Cantidad" error={errores.cantidad}>
                  <Input
                    type="number"
                    min={1}
                    error={!!errores.cantidad}
                    value={cantidad}
                    onChange={(e) => {
                      const valor = e.target.value;
                      setCantidad(valor);
                      validarCampo("cantidad", valor);
                    }}
                  />
                </Field>
                <Field label="Precio (Bs)" error={errores.precio}>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    error={!!errores.precio}
                    value={precio}
                    onChange={(e) => {
                      const valor = e.target.value;
                      setPrecio(valor);
                      validarCampo("precio", valor);
                    }}
                    placeholder="uso precio de catálogo"
                  />
                </Field>
                <div className="flex items-end">
                  <Button onClick={agregarItem} variant="outline">Agregar</Button>
                </div>
              </div>

              {lineas.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="tabla-cabecera bg-gray-800">
                        <th className="px-3 py-2 font-semibold text-white">Producto</th>
                        <th className="px-3 py-2 font-semibold text-white">Cantidad</th>
                        <th className="px-3 py-2 font-semibold text-white">Precio unitario</th>
                        <th className="px-3 py-2 font-semibold text-white">Subtotal</th>
                        <th className="px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {lineas.map((l) => (
                        <tr key={l.id_producto}>
                          <td className="px-3 py-2 font-medium text-gray-900">{l.nombre}</td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={1}
                              value={l.cantidad}
                              onChange={(e) =>
                                setItems((prev) =>
                                  prev.map((i) => (i.id_producto === l.id_producto ? { ...i, cantidad: Math.max(1, Math.trunc(Number(e.target.value) || 0)) } : i))
                                )
                              }
                              className="w-16 rounded border border-gray-300 px-2 py-1 text-sm"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={l.precio_unitario}
                              onChange={(e) =>
                                setItems((prev) =>
                                  prev.map((i) => (i.id_producto === l.id_producto ? { ...i, precio_unitario: Math.max(0, Number(e.target.value) || 0) } : i))
                                )
                              }
                              className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
                            />
                          </td>
                          <td className="px-3 py-2 font-semibold text-gray-900">{dinero.format(l.importe)}</td>
                          <td className="px-3 py-2">
                            <button
                              onClick={() => setItems((prev) => prev.filter((i) => i.id_producto !== l.id_producto))}
                              className="text-red-500 hover:text-red-700"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Aún no hay productos en la compra.</p>
              )}
            </section>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Descuento global (Bs)">
                <Input type="number" min={0} step="0.01" value={descuentoGlobal} onChange={(e) => setDescuentoGlobal(e.target.value)} />
              </Field>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 text-sm">
              <div className="flex justify-between py-1 text-gray-600">
                <span>Subtotal</span>
                <span>{dinero.format(subtotal)}</span>
              </div>
              <div className="flex justify-between py-1 text-gray-600">
                <span>Descuento</span>
                <span>{dinero.format(descuento)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 py-1 text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>{dinero.format(total)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving || lineas.length === 0}>
                {saving ? "Registrando…" : "Registrar compra"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}