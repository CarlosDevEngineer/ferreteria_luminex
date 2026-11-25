"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, Select, SuccessMessage } from "../../components/ui";
import type { InventarioDTO } from "./types";

export function InventarioTable({ inventario }: { inventario: InventarioDTO[] }) {
  const router = useRouter();
  const [editando, setEditando] = useState<InventarioDTO | null>(null);
  const [stockActual, setStockActual] = useState("0");
  const [stockMinimo, setStockMinimo] = useState("0");
  const [ubicacion, setUbicacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errores, setErrores] = useState<{ stockActual?: string; stockMinimo?: string }>({});

  function validarStock(campo: "stockActual" | "stockMinimo", valor: string) {
    const mensaje = !/^\d+$/.test(valor.trim())
      ? "El stock debe ser un número entero"
      : Number(valor) < 0
        ? "El stock no puede ser negativo"
        : "";
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const bajos = inventario.filter((i) => i.estado && i.stock_actual <= i.stock_minimo);

  function abrir(i: InventarioDTO) {
    setEditando(i);
    setStockActual(String(i.stock_actual));
    setStockMinimo(String(i.stock_minimo));
    setUbicacion(i.ubicacion ?? "");
    setError(null);
    setOk(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    const erroresStock = [validarStock("stockActual", stockActual), validarStock("stockMinimo", stockMinimo)];
    if (erroresStock.some(Boolean)) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      const res = await fetch(`/api/inventario/${editando.id_producto}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stock_actual: Number(stockActual) || 0,
          stock_minimo: Number(stockMinimo) || 0,
          ubicacion,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al actualizar el stock");
        return;
      }
      setOk(`Stock de "${editando.nombre}" actualizado.`);
      setEditando(null);
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <SuccessMessage text={ok} />
      <ErrorMessage text={error} />

      {bajos.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="font-semibold">Alerta de stock mínimo</p>
          <p>
            Hay {bajos.length} producto{bajos.length === 1 ? "" : "s"} con stock igual o por debajo del mínimo
            registrado. Revisa el inventario y registra compras para reabastecer.
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Código", "Producto", "Stock actual", "Stock mínimo", "Ubicación", "Estado", "Acciones"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {inventario.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  Sin registros de inventario. Registra productos para verlos aquí.
                </td>
              </tr>
            ) : (
              inventario.map((i) => {
                const bajo = i.estado && i.stock_actual <= i.stock_minimo;
                return (
                  <tr key={i.id_inventario} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{i.codigo}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{i.nombre}</td>
                    <td className="px-4 py-3">
                      <Badge tone={bajo ? "red" : "green"}>{i.stock_actual}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{i.stock_minimo}</td>
                    <td className="px-4 py-3 text-gray-600">{i.ubicacion ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={bajo ? "red" : "slate"}>{bajo ? "Bajo" : "OK"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="soft" className="px-3 py-1 text-xs" onClick={() => abrir(i)}>
                        Actualizar
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal open={editando !== null} onClose={() => setEditando(null)} title={`Actualizar stock${editando ? `: ${editando.nombre}` : ""}`}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Stock actual" error={errores.stockActual}>
            <Input
              type="number"
              min={0}
              required
              error={!!errores.stockActual}
              value={stockActual}
              onChange={(e) => {
                const valor = e.target.value;
                setStockActual(valor);
                validarStock("stockActual", valor);
              }}
            />
          </Field>
          <Field label="Stock mínimo" error={errores.stockMinimo}>
            <Input
              type="number"
              min={0}
              required
              error={!!errores.stockMinimo}
              value={stockMinimo}
              onChange={(e) => {
                const valor = e.target.value;
                setStockMinimo(valor);
                validarStock("stockMinimo", valor);
              }}
            />
          </Field>
          <Field label="Ubicación">
            <Select value={ubicacion} onChange={(e) => setUbicacion(e.target.value)} className="w-full">
              <option value="">Sin asignar</option>
              <option value="A1">Estante A1</option>
              <option value="A2">Estante A2</option>
              <option value="B1">Estante B1</option>
              <option value="B2">Estante B2</option>
              <option value="C1">Estante C1</option>
              <option value="BODEGA">Bodega</option>
            </Select>
          </Field>
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
            El sistema registra un movimiento de inventario y escribe la alerta automáticamente si el stock queda bajo el mínimo.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}