"use client";

import { useMemo, useState } from "react";

import { dinero } from "@/lib/format";
import { Icon } from "../../components/icons";
import { Button, ErrorMessage, Field, Input, Modal, Select, Textarea } from "../../components/ui";
import { ModalRecibo, reciboDesdeRespuesta } from "./recibo";
import type { ClienteOption, ProductoOption, ReciboData, VentaCreadaDTO } from "./types";

type CartItem = {
  id_producto: number;
  codigo: string;
  nombre: string;
  precio_venta: number;
  stock: number;
  cantidad: number;
  descuento: number;
};

export function NuevaVentaForm({
  clientes,
  productos,
  onDone,
}: {
  clientes: ClienteOption[];
  productos: ProductoOption[];
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recibo, setRecibo] = useState<ReciboData | null>(null);
  const [saving, setSaving] = useState(false);

  const [clienteId, setClienteId] = useState("");
  const [nuevoCliente, setNuevoCliente] = useState(false);
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteApellido, setClienteApellido] = useState("");
  const [clienteCi, setClienteCi] = useState("");
  const [clienteTel, setClienteTel] = useState("");

  const [prodId, setProdId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [items, setItems] = useState<CartItem[]>([]);
  const [descuentoGlobal, setDescuentoGlobal] = useState("0");
  const [metodoPago, setMetodoPago] = useState("EFECTIVO");
  const [observaciones, setObservaciones] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]*$/;
  const SOLO_DIGITOS = /^[0-9]*$/;
  const NUMEROS = /^-?\d+(\.\d+)?$/;

  function valorCampo(campo: string) {
    switch (campo) {
      case "clienteNombre":
        return clienteNombre;
      case "clienteApellido":
        return clienteApellido;
      case "clienteCi":
        return clienteCi;
      case "clienteTel":
        return clienteTel;
      case "descuentoGlobal":
        return descuentoGlobal;
      default:
        return "";
    }
  }

  function validarCampo(campo: string, valor: string) {
    let mensaje = "";
    if (campo === "clienteNombre") {
      if (!valor.trim()) mensaje = "El nombre del cliente es obligatorio";
      else if (!SOLO_LETRAS.test(valor)) mensaje = "El nombre solo puede contener letras";
    }
    if (campo === "clienteApellido" && valor && !SOLO_LETRAS.test(valor)) {
      mensaje = "El apellido solo puede contener letras";
    }
    if (campo === "clienteCi") {
      if (valor && !SOLO_DIGITOS.test(valor)) mensaje = "La CI/NIT solo puede contener números";
      else if (valor && (valor.length < 7 || valor.length > 12)) mensaje = "La CI/NIT debe tener entre 7 y 12 dígitos";
    }
    if (campo === "clienteTel") {
      if (valor && !SOLO_DIGITOS.test(valor)) mensaje = "El teléfono solo puede contener números";
      else if (valor && (valor.length < 7 || valor.length > 15)) mensaje = "El teléfono debe tener entre 7 y 15 dígitos";
    }
    if (campo === "descuentoGlobal") {
      if (!NUMEROS.test(valor)) mensaje = "Ingresa un número válido (ej: 10.50)";
      else if (Number(valor) < 0) mensaje = "El descuento no puede ser negativo";
      else if (Number(valor) > subtotal && subtotal > 0) mensaje = "El descuento no puede superar el subtotal";
    }
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const conStock = useMemo(() => productos.filter((p) => p.stock_actual > 0), [productos]);

  const lineas = useMemo(() => {
    return items.map((i) => {
      const base = i.cantidad * i.precio_venta;
      const d = Math.min(i.descuento, base);
      return { ...i, importe: base, lineSubtotal: base - d };
    });
  }, [items]);

  const subtotal = lineas.reduce((acc, l) => acc + l.lineSubtotal, 0);
  const descuento = Math.min(subtotal, Number(descuentoGlobal) || 0);
  const total = subtotal - descuento;

  function abrir() {
    setOpen(true);
    setError(null);
    setRecibo(null);
    setClienteId("");
    setNuevoCliente(false);
    setClienteNombre("");
    setClienteApellido("");
    setClienteCi("");
    setClienteTel("");
    setProdId("");
    setCantidad("1");
    setItems([]);
    setDescuentoGlobal("0");
    setMetodoPago("EFECTIVO");
    setObservaciones("");
    setErrores({});
  }

  function agregarItem() {
    const p = productos.find((x) => x.id_producto === Number(prodId));
    if (!p) return setError("Selecciona un producto");
    const cant = Math.max(1, Math.trunc(Number(cantidad) || 0));
    if (cant <= 0) return setError("Cantidad inválida");

    const existente = items.find((i) => i.id_producto === p.id_producto);
    const totalCant = (existente?.cantidad ?? 0) + cant;
    if (totalCant > p.stock_actual) {
      return setError(`Stock insuficiente de "${p.nombre}" (disponible: ${p.stock_actual})`);
    }

    if (existente) {
      setItems((prev) =>
        prev.map((i) => (i.id_producto === p.id_producto ? { ...i, cantidad: totalCant } : i))
      );
    } else {
      setItems((prev) => [
        ...prev,
        { id_producto: p.id_producto, codigo: p.codigo, nombre: p.nombre, precio_venta: p.precio_venta, stock: p.stock_actual, cantidad: cant, descuento: 0 },
      ]);
    }
    setError(null);
    setProdId("");
    setCantidad("1");
  }

  function setCantidadItem(id: number, cant: number) {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id_producto !== id) return i;
        const c = Math.max(1, Math.trunc(cant || 0));
        if (c > i.stock) {
          setError(`Stock insuficiente de "${i.nombre}" (disponible: ${i.stock})`);
          return i;
        }
        return { ...i, cantidad: c };
      })
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lineas.length === 0) {
      setError("Agrega al menos un producto a la venta");
      return;
    }
    const campos = nuevoCliente
      ? ["clienteNombre", "clienteApellido", "clienteCi", "clienteTel", "descuentoGlobal"]
      : ["descuentoGlobal"];
    const fallos = campos.map((c) => validarCampo(c, valorCampo(c)));
    if (fallos.some(Boolean)) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_cliente: clienteId ? Number(clienteId) : undefined,
          cliente: nuevoCliente ? { nombre: clienteNombre, apellido: clienteApellido, ci_nit: clienteCi, telefono: clienteTel } : undefined,
          items: lineas.map((l) => ({ id_producto: l.id_producto, cantidad: l.cantidad, descuento: l.descuento })),
          descuento: descuento,
          metodo_pago: metodoPago,
          observaciones: observaciones || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.venta) {
        setError(data?.error ?? "Error al registrar la venta");
        return;
      }
      setRecibo(reciboDesdeRespuesta(data.venta as VentaCreadaDTO));
      setOpen(false);
      setItems([]);
      setNuevoCliente(false);
      setDescuentoGlobal("0");
      setObservaciones("");
      onDone?.();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button onClick={abrir}>+ Nueva venta</Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar nueva venta" wide>
        <form onSubmit={submit} className="space-y-5">
          <ErrorMessage text={error} />

          <section>
            <h3 className="mb-2 font-semibold text-gray-800">1. Cliente</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Cliente registrado">
                <Select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setNuevoCliente(false); }}>
                  <option value="">Cliente ocasional</option>
                  {clientes.map((c) => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre} {c.apellido ?? ""} {c.ci_nit ? `(${c.ci_nit})` : ""}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={nuevoCliente}
                    onChange={(e) => { setNuevoCliente(e.target.checked); if (e.target.checked) setClienteId(""); }}
                  />
                  Registrar datos de un cliente nuevo
                </label>
              </div>
              {nuevoCliente && (
                <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                  <Field label="Nombre" error={errores.clienteNombre}>
                    <Input
                      required
                      error={!!errores.clienteNombre}
                      value={clienteNombre}
                      onChange={(e) => {
                        const valor = e.target.value;
                        setClienteNombre(valor);
                        validarCampo("clienteNombre", valor);
                      }}
                    />
                  </Field>
                  <Field label="Apellido" error={errores.clienteApellido}>
                    <Input
                      error={!!errores.clienteApellido}
                      value={clienteApellido}
                      onChange={(e) => {
                        const valor = e.target.value;
                        setClienteApellido(valor);
                        validarCampo("clienteApellido", valor);
                      }}
                    />
                  </Field>
                  <Field label="CI / NIT" error={errores.clienteCi}>
                    <Input
                      inputMode="numeric"
                      error={!!errores.clienteCi}
                      value={clienteCi}
                      onChange={(e) => {
                        const valor = e.target.value;
                        setClienteCi(valor);
                        validarCampo("clienteCi", valor);
                      }}
                    />
                  </Field>
                  <Field label="Teléfono" error={errores.clienteTel}>
                    <Input
                      inputMode="numeric"
                      error={!!errores.clienteTel}
                      value={clienteTel}
                      onChange={(e) => {
                        const valor = e.target.value;
                        setClienteTel(valor);
                        validarCampo("clienteTel", valor);
                      }}
                    />
                  </Field>
                </div>
              )}
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-semibold text-gray-800">2. Productos</h3>
            <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_100px_auto]">
              <Field label="Producto">
                <Select value={prodId} onChange={(e) => setProdId(e.target.value)}>
                  <option value="">Selecciona un producto…</option>
                  {conStock.map((p) => (
                    <option key={p.id_producto} value={p.id_producto}>
                      {p.nombre} ({p.codigo}) — {dinero.format(p.precio_venta)} | stock {p.stock_actual}
                    </option>
                  ))}
                  {conStock.length === 0 && <option disabled>No hay productos con stock</option>}
                </Select>
              </Field>
              <Field label="Cantidad">
                <Input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
              </Field>
              <div className="flex items-end">
                <Button onClick={agregarItem} variant="outline">Agregar</Button>
              </div>
            </div>

            {lineas.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl bg-white shadow">
                <table className="w-full whitespace-nowrap text-left">
                  <thead>
                    <tr className="tabla-cabecera bg-gray-800">
                      {["Producto", "Precio", "Cantidad", "Descuento", "Subtotal"].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-sm font-semibold uppercase text-white">
                          {h}
                        </th>
                      ))}
                      <th className="px-4 py-3 text-white" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {lineas.map((l) => (
                      <tr key={l.id_producto} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{l.nombre}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{dinero.format(l.precio_venta)}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={1}
                            value={l.cantidad}
                            onChange={(e) => setCantidadItem(l.id_producto, Number(e.target.value))}
                            className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-800"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={l.descuento}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((i) => (i.id_producto === l.id_producto ? { ...i, descuento: Math.max(0, Number(e.target.value) || 0) } : i))
                              )
                            }
                            className="w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-800"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-gray-800">{dinero.format(l.lineSubtotal)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setItems((prev) => prev.filter((i) => i.id_producto !== l.id_producto))}
                            aria-label="Quitar producto"
                            className="rounded-lg p-1 text-red-500 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Icon name="cerrar" className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-gray-400">Aún no hay productos en la venta.</p>
            )}
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            <Field label="Método de pago">
              <Select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </Select>
            </Field>
            <Field label="Descuento global (Bs)" error={errores.descuentoGlobal}>
              <Input
                type="number"
                min={0}
                step="0.01"
                error={!!errores.descuentoGlobal}
                value={descuentoGlobal}
                onChange={(e) => {
                  const valor = e.target.value;
                  setDescuentoGlobal(valor);
                  validarCampo("descuentoGlobal", valor);
                }}
              />
            </Field>
            <Field label="Observaciones" className="sm:col-span-2">
              <Textarea rows={2} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
            </Field>
          </section>

          <div className="rounded-2xl bg-gray-800 p-6 text-white">
            <div className="flex justify-between py-1 text-sm text-white/70">
              <span>Subtotal</span>
              <span>{dinero.format(subtotal)}</span>
            </div>
            <div className="flex justify-between py-1 text-sm text-white/70">
              <span>Descuento</span>
              <span>{dinero.format(descuento)}</span>
            </div>
            <div className="flex justify-between border-t border-white/20 py-2 text-lg font-bold">
              <span>Total</span>
              <span>{dinero.format(total)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || lineas.length === 0} className="flex-1">
              {saving ? "Registrando…" : "Registrar venta"}
            </Button>
          </div>
        </form>
      </Modal>

      {recibo && (
        <ModalRecibo
          data={recibo}
          onClose={() => setRecibo(null)}
          onNueva={() => {
            setRecibo(null);
            abrir();
          }}
        />
      )}
    </>
  );
}
