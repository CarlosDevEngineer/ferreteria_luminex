"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { dinero } from "@/lib/format";
import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, Select, SuccessMessage, Textarea } from "../../components/ui";
import type { CategoriaDTO, ProductoDTO, ProveedorDTO } from "./types";

const UNIDADES = ["UNIDAD", "CAJA", "GALON", "LITRO", "METRO", "KILO", "PAR", "BOLSA", "ROLLO", "CARTUCHO"];

const emptyForm = {
  id_categoria: "",
  id_proveedor: "",
  codigo: "",
  nombre: "",
  descripcion: "",
  unidad_medida: "UNIDAD",
  precio_compra: "0",
  precio_venta: "0",
  stock_minimo: "0",
  stock_actual: "0",
  ubicacion: "",
};

type FormState = typeof emptyForm;
type Errores = Partial<Record<keyof FormState, string>>;

const NUMEROS = /^-?\d+(\.\d+)?$/;
const CODIGO = /^[A-Za-z0-9._-]{1,50}$/;

function validar(campo: keyof FormState, valor: string, esNuevo: boolean): string {
  switch (campo) {
    case "id_categoria":
      if (!valor) return "Selecciona una categoría";
      return "";
    case "id_proveedor":
      if (!valor) return "Selecciona un proveedor";
      return "";
    case "codigo":
      if (!valor.trim()) return "El código es obligatorio";
      if (!CODIGO.test(valor.trim())) return "El código solo puede contener letras, números, . _ -";
      return "";
    case "nombre":
      if (!valor.trim()) return "El nombre es obligatorio";
      if (valor.trim().length > 150) return "El nombre no puede superar los 150 caracteres";
      return "";
    case "descripcion":
      if (valor.length > 250) return "La descripción no puede superar los 250 caracteres";
      return "";
    case "unidad_medida":
      if (!valor) return "Selecciona una unidad de medida";
      return "";
    case "precio_compra":
    case "precio_venta":
      if (!valor.trim()) return "El precio es obligatorio";
      if (!NUMEROS.test(valor)) return "Ingresa un número válido (ej: 12.50)";
      if (Number(valor) <= 0) return "El precio debe ser mayor a 0";
      return "";
    case "stock_minimo":
    case "stock_actual":
      if (valor && !/^\d+$/.test(valor)) return "El stock debe ser un número entero";
      return "";
    case "ubicacion":
      if (esNuevo && !valor.trim()) return "La ubicación es obligatoria";
      if (valor.length > 100) return "La ubicación no puede superar los 100 caracteres";
      return "";
  }
}

export function ProductosTable({
  productos,
  categorias,
  proveedores,
}: {
  productos: ProductoDTO[];
  categorias: CategoriaDTO[];
  proveedores: ProveedorDTO[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [soloActivos, setSoloActivos] = useState(false);
  const [soloBajoStock, setSoloBajoStock] = useState(false);
  const [idCategoria, setIdCategoria] = useState("");

  const [modal, setModal] = useState<"nuevo" | ProductoDTO | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errores, setErrores] = useState<Errores>({});

  function validarCampo(campo: keyof FormState, valor: string) {
    const mensaje = validar(campo, valor, modal === "nuevo");
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const filtrados = useMemo(() => {
    const texto = q.trim().toLowerCase();
    return productos.filter((p) => {
      if (soloActivos && !p.estado) return false;
      if (soloBajoStock) {
        const bajo = p.inventario && p.inventario.stock_actual <= p.inventario.stock_minimo;
        if (!bajo) return false;
      }
      if (idCategoria && p.categoria.id_categoria !== Number(idCategoria)) return false;
      if (!texto) return true;
      return (
        p.codigo.toLowerCase().includes(texto) ||
        p.nombre.toLowerCase().includes(texto) ||
        p.categoria.nombre.toLowerCase().includes(texto)
      );
    });
  }, [productos, q, soloActivos, soloBajoStock, idCategoria]);

  function abrirNuevo() {
    setForm({
      ...emptyForm,
      id_categoria: categorias.find((c) => c.estado)?.id_categoria?.toString() ?? "",
      id_proveedor: proveedores.find((p) => p.estado)?.id_proveedor?.toString() ?? "",
    });
setError(null);
    setOk(null);
    setErrores({});
    setModal("nuevo");
  }

  function abrirEditar(p: ProductoDTO) {
    setForm({
      id_categoria: String(p.categoria.id_categoria),
      id_proveedor: String(p.proveedor.id_proveedor),
      codigo: p.codigo,
      nombre: p.nombre,
      descripcion: p.descripcion ?? "",
      unidad_medida: p.unidad_medida,
      precio_compra: String(p.precio_compra),
      precio_venta: String(p.precio_venta),
      stock_minimo: String(p.stock_minimo),
      stock_actual: String(p.inventario?.stock_actual ?? 0),
ubicacion: p.inventario?.ubicacion ?? "",
    });
    setError(null);
    setOk(null);
    setErrores({});
    setModal(p);
  }

  const esNuevo = modal === "nuevo";
  const editando = modal !== null && !esNuevo ? (modal as ProductoDTO) : null;

  async function toggleEstado(p: ProductoDTO) {
    setError(null);
    setOk(null);
    const res = await fetch(`/api/productos/${p.id_producto}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: !p.estado }),
    });
    if (res.ok) {
      setOk(`Producto "${p.nombre}" ${p.estado ? "desactivado" : "activado"}.`);
      router.refresh();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Error al cambiar el estado");
    }
  }

async function submit(e: React.FormEvent) {
    e.preventDefault();
    const campos: (keyof FormState)[] = [
      "id_categoria",
      "id_proveedor",
      "codigo",
      "nombre",
      "descripcion",
      "unidad_medida",
      "precio_compra",
      "precio_venta",
      "stock_minimo",
      ...(esNuevo ? (["stock_actual", "ubicacion"] as (keyof FormState)[]) : []),
    ];
    const nuevos = campos.map((c) => validarCampo(c, form[c]));
    if (nuevos.some(Boolean)) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      const url = editando ? `/api/productos/${editando.id_producto}` : "/api/productos";
      const method = editando ? "PUT" : "POST";
      const body = {
        ...form,
        stock_minimo: form.stock_minimo || "0",
        ...(esNuevo ? { stock_actual: form.stock_actual || "0" } : {}),
        ...(esNuevo ? { ubicacion: form.ubicacion } : {}),
      };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al guardar el producto");
        return;
      }
      setOk(editando ? "Producto actualizado correctamente." : "Producto registrado correctamente.");
      setModal(null);
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setSaving(false);
    }
  }

const input = (nombre: keyof FormState) => ({
    value: form[nombre],
    error: !!errores[nombre],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const valor = e.target.value;
      setForm((f) => ({ ...f, [nombre]: valor }));
      validarCampo(nombre, valor);
    },
  });

  return (
    <div className="space-y-4">
      <SuccessMessage text={ok} />
      <ErrorMessage text={error} />

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Buscar por código, nombre o categoría…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[260px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
        />
        <Select value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} className="w-auto">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id_categoria} value={c.id_categoria}>
              {c.nombre}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={soloActivos} onChange={(e) => setSoloActivos(e.target.checked)} />
          Solo activos
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={soloBajoStock} onChange={(e) => setSoloBajoStock(e.target.checked)} />
          Stock bajo
        </label>
        <div className="ml-auto">
          <Button onClick={abrirNuevo}>+ Nuevo producto</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Código", "Producto", "Categoría", "Proveedor", "P. compra", "P. venta", "Stock", "Estado", "Acciones"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                  Sin productos que coincidan.
                </td>
              </tr>
            ) : (
              filtrados.map((p) => {
                const stock = p.inventario?.stock_actual ?? 0;
                const bajo = p.inventario !== null && stock <= p.inventario.stock_minimo;
                return (
                  <tr key={p.id_producto} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.codigo}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {p.nombre} ({p.unidad_medida})
                      {p.descripcion && <p className="text-xs font-normal text-gray-400">{p.descripcion}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.categoria.nombre}</td>
                    <td className="px-4 py-3 text-gray-600">{p.proveedor.razon_social}</td>
                    <td className="px-4 py-3 text-gray-600">{dinero.format(p.precio_compra)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{dinero.format(p.precio_venta)}</td>
                    <td className="px-4 py-3">
                      {p.inventario ? (
                        <span className="flex items-center gap-2">
                          <Badge tone={bajo ? "red" : "green"}>{stock}</Badge>
                          {bajo && <span className="text-xs text-red-500">mínimo {p.inventario.stock_minimo}</span>}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.estado ? "green" : "red"}>{p.estado ? "Activo" : "Inactivo"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button variant="soft" className="px-3 py-1 text-xs" onClick={() => abrirEditar(p)}>
                          Editar
                        </Button>
                        <Button
                          variant={p.estado ? "dangerSoft" : "success"}
                          className="px-3 py-1 text-xs"
                          onClick={() => toggleEstado(p)}
                        >
                          {p.estado ? "Desactivar" : "Activar"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={esNuevo ? "Nuevo producto" : "Editar producto"}
        wide
      >
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
<Field label="Categoría" error={errores.id_categoria}>
            <Select required {...input("id_categoria")}>
              <option value="">Selecciona…</option>
              {categorias.map((c) => (
                <option key={c.id_categoria} value={c.id_categoria}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Proveedor" error={errores.id_proveedor}>
            <Select required {...input("id_proveedor")}>
              <option value="">Selecciona…</option>
              {proveedores.map((p) => (
                <option key={p.id_proveedor} value={p.id_proveedor}>
                  {p.razon_social}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Código" error={errores.codigo}>
            <Input required placeholder="PR-001" {...input("codigo")} />
          </Field>
          <Field label="Nombre" className="sm:col-span-2" error={errores.nombre}>
            <Input required placeholder="Clavo de acero 2 pulgadas" {...input("nombre")} />
          </Field>
          <Field label="Descripción" className="sm:col-span-2" error={errores.descripcion}>
            <Textarea rows={2} {...input("descripcion")} />
          </Field>
          <Field label="Unidad de medida" error={errores.unidad_medida}>
            <Select required {...input("unidad_medida")}>
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Stock mínimo" error={errores.stock_minimo}>
            <Input type="number" min={0} {...input("stock_minimo")} />
          </Field>
          <Field label="Precio de compra (Bs)" error={errores.precio_compra}>
            <Input type="number" min={0} step="0.01" required {...input("precio_compra")} />
          </Field>
          <Field label="Precio de venta (Bs)" error={errores.precio_venta}>
            <Input type="number" min={0} step="0.01" required {...input("precio_venta")} />
          </Field>
          {esNuevo && (
            <>
              <Field label="Stock inicial" error={errores.stock_actual}>
                <Input type="number" min={0} {...input("stock_actual")} />
              </Field>
              <Field label="Ubicación" error={errores.ubicacion}>
                <Input placeholder="Estante A2" {...input("ubicacion")} />
              </Field>
            </>
          )}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModal(null)}>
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