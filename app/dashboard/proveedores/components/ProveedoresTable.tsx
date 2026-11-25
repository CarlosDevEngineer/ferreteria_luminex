"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, SuccessMessage } from "../../components/ui";
import type { ProveedorDTO } from "./types";

const emptyForm = {
  razon_social: "",
  contacto: "",
  nit: "",
  telefono: "",
  correo: "",
direccion: "",
};

type Errores = Partial<Record<keyof typeof emptyForm, string>>;

const SOLO_DIGITOS = /^[0-9]*$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validar(campo: keyof typeof emptyForm, valor: string): string {
  switch (campo) {
    case "razon_social":
      if (!valor.trim()) return "La razón social es obligatoria";
      if (valor.trim().length > 150) return "La razón social no puede superar los 150 caracteres";
      return "";
    case "contacto":
      if (valor.length > 100) return "El contacto no puede superar los 100 caracteres";
      return "";
    case "nit":
      if (valor && !SOLO_DIGITOS.test(valor)) return "El NIT solo puede contener números";
      if (valor && (valor.length < 7 || valor.length > 12)) return "El NIT debe tener entre 7 y 12 dígitos";
      return "";
    case "telefono":
      if (valor && !SOLO_DIGITOS.test(valor)) return "El teléfono solo puede contener números";
      if (valor && (valor.length < 7 || valor.length > 15)) return "El teléfono debe tener entre 7 y 15 dígitos";
      return "";
    case "correo":
      if (valor && !CORREO.test(valor.trim())) return "Ingresa un correo electrónico válido";
      return "";
    case "direccion":
      if (valor.length > 200) return "La dirección no puede superar los 200 caracteres";
      return "";
  }
}

export function ProveedoresTable({ proveedores }: { proveedores: ProveedorDTO[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<"nuevo" | ProveedorDTO | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errores, setErrores] = useState<Errores>({});

  const campos = Object.keys(emptyForm) as (keyof typeof emptyForm)[];

  function validarCampo(campo: keyof typeof emptyForm, valor: string) {
    const mensaje = validar(campo, valor);
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  const filtrados = useMemo(() => {
    const texto = q.trim().toLowerCase();
    if (!texto) return proveedores;
    return proveedores.filter(
      (p) =>
        p.razon_social.toLowerCase().includes(texto) ||
        (p.nit ?? "").toLowerCase().includes(texto) ||
        (p.contacto ?? "").toLowerCase().includes(texto)
    );
  }, [proveedores, q]);

function abrirNuevo() {
    setForm(emptyForm);
    setError(null);
    setOk(null);
    setErrores({});
    setModal("nuevo");
  }

  function abrirEditar(p: ProveedorDTO) {
    setForm({
      razon_social: p.razon_social,
      contacto: p.contacto ?? "",
      nit: p.nit ?? "",
      telefono: p.telefono ?? "",
      correo: p.correo ?? "",
direccion: p.direccion ?? "",
    });
    setError(null);
    setOk(null);
    setErrores({});
    setModal(p);
  }

  const esNuevo = modal === "nuevo";
  const editando = modal !== null && !esNuevo ? (modal as ProveedorDTO) : null;

  const set = (campo: keyof typeof emptyForm) => ({
    value: form[campo],
    error: !!errores[campo],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const valor = e.target.value;
      setForm((f) => ({ ...f, [campo]: valor }));
      validarCampo(campo, valor);
    },
  });

  async function toggle(p: ProveedorDTO) {
    setError(null);
    setOk(null);
    const res = await fetch(`/api/proveedores/${p.id_proveedor}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: !p.estado }),
    });
    if (res.ok) {
      setOk(`Proveedor "${p.razon_social}" ${p.estado ? "desactivado" : "activado"}.`);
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
      const url = editando ? `/api/proveedores/${editando.id_proveedor}` : "/api/proveedores";
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al guardar el proveedor");
        return;
      }
      setOk(editando ? "Proveedor actualizado correctamente." : "Proveedor registrado correctamente.");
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
          placeholder="Buscar por razón social, NIT o contacto…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[260px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
        />
        <div className="ml-auto">
          <Button onClick={abrirNuevo}>+ Nuevo proveedor</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Razón social", "Contacto", "NIT", "Teléfono", "Correo", "Compras", "Estado", "Acciones"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  Sin proveedores que coincidan.
                </td>
              </tr>
            ) : (
              filtrados.map((p) => (
                <tr key={p.id_proveedor} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.razon_social}</td>
                  <td className="px-4 py-3 text-gray-600">{p.contacto ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.nit ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.telefono ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.correo ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.compras}</td>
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
                        onClick={() => toggle(p)}
                      >
                        {p.estado ? "Desactivar" : "Activar"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={esNuevo ? "Nuevo proveedor" : "Editar proveedor"}
        wide
      >
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
<Field label="Razón social" className="sm:col-span-2" error={errores.razon_social}>
            <Input required {...set("razon_social")} />
          </Field>
          <Field label="Contacto" error={errores.contacto}>
            <Input {...set("contacto")} />
          </Field>
          <Field label="NIT" error={errores.nit}>
            <Input inputMode="numeric" {...set("nit")} />
          </Field>
          <Field label="Teléfono" error={errores.telefono}>
            <Input inputMode="numeric" {...set("telefono")} />
          </Field>
          <Field label="Correo" error={errores.correo}>
            <Input type="email" {...set("correo")} />
          </Field>
          <Field label="Dirección" className="sm:col-span-2" error={errores.direccion}>
            <Input {...set("direccion")} />
          </Field>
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