"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, SuccessMessage, Textarea } from "../../components/ui";
import type { CategoriaDTO } from "./types";

const emptyForm = { nombre: "", descripcion: "" };

type Errores = Partial<Record<keyof typeof emptyForm, string>>;

function validar(campo: keyof typeof emptyForm, valor: string): string {
  if (campo === "nombre") {
    if (!valor.trim()) return "El nombre es obligatorio";
    if (valor.trim().length > 100) return "El nombre no puede superar los 100 caracteres";
  }
  if (campo === "descripcion" && valor.length > 200) return "La descripción no puede superar los 200 caracteres";
  return "";
}

export function CategoriasTable({ categorias }: { categorias: CategoriaDTO[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<"nuevo" | CategoriaDTO | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errores, setErrores] = useState<Errores>({});

  const campos: (keyof typeof emptyForm)[] = ["nombre", "descripcion"];

  function validarCampo(campo: keyof typeof emptyForm, valor: string) {
    const mensaje = validar(campo, valor);
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const filtrados = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!texto) return categorias;
    return categorias.filter(
      (c) => c.nombre.toLowerCase().includes(texto) || (c.descripcion ?? "").toLowerCase().includes(texto)
    );
  }, [categorias, q]);

function abrirNuevo() {
    setForm(emptyForm);
    setError(null);
    setOk(null);
    setErrores({});
    setModal("nuevo");
  }

  function abrirEditar(c: CategoriaDTO) {
    setForm({ nombre: c.nombre, descripcion: c.descripcion ?? "" });
    setError(null);
    setOk(null);
    setErrores({});
    setModal(c);
  }

  const esNuevo = modal === "nuevo";
  const editando = modal !== null && !esNuevo ? (modal as CategoriaDTO) : null;

  async function toggle(c: CategoriaDTO) {
    setError(null);
    setOk(null);
    const res = await fetch(`/api/categorias/${c.id_categoria}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: !c.estado }),
    });
    if (res.ok) {
      setOk(`Categoría "${c.nombre}" ${c.estado ? "desactivada" : "activada"}.`);
      router.refresh();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Error al cambiar el estado");
    }
  }

async function submit(e: React.FormEvent) {
    e.preventDefault();
    const nuevos = campos.map((c) => validarCampo(c, form[c]));
    if (nuevos.some(Boolean)) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      const url = editando ? `/api/categorias/${editando.id_categoria}` : "/api/categorias";
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al guardar la categoría");
        return;
      }
      setOk(editando ? "Categoría actualizada correctamente." : "Categoría registrada correctamente.");
      setModal(null);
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

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Buscar categoría…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[260px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
        />
        <div className="ml-auto">
          <Button onClick={abrirNuevo}>+ Nueva categoría</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Categoría", "Descripción", "Productos", "Estado", "Acciones"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Sin categorías que coincidan.
                </td>
              </tr>
            ) : (
              filtrados.map((c) => (
                <tr key={c.id_categoria} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.nombre}</td>
                  <td className="px-4 py-3 text-gray-600">{c.descripcion ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{c.productos}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.estado ? "green" : "red"}>{c.estado ? "Activa" : "Inactiva"}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="soft" className="px-3 py-1 text-xs" onClick={() => abrirEditar(c)}>
                        Editar
                      </Button>
                      <Button
                        variant={c.estado ? "dangerSoft" : "success"}
                        className="px-3 py-1 text-xs"
                        onClick={() => toggle(c)}
                      >
                        {c.estado ? "Desactivar" : "Activar"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modal !== null} onClose={() => setModal(null)} title={esNuevo ? "Nueva categoría" : "Editar categoría"}>
        <form onSubmit={submit} className="space-y-4">
<Field label="Nombre" error={errores.nombre}>
            <Input
              required
              error={!!errores.nombre}
              {...{
                value: form.nombre,
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  const valor = e.target.value;
                  setForm((f) => ({ ...f, nombre: valor }));
                  validarCampo("nombre", valor);
                },
              }}
            />
          </Field>
          <Field label="Descripción" error={errores.descripcion}>
            <Textarea
              rows={3}
              error={!!errores.descripcion}
              {...{
                value: form.descripcion,
                onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
                  const valor = e.target.value;
                  setForm((f) => ({ ...f, descripcion: valor }));
                  validarCampo("descripcion", valor);
                },
              }}
            />
          </Field>
          <div className="flex justify-end gap-2">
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