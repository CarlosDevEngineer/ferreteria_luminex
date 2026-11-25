"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, SuccessMessage } from "../../components/ui";
import type { ClienteDTO } from "./types";

const emptyForm = {
  nombre: "",
  apellido: "",
  ci_nit: "",
  telefono: "",
  correo: "",
  direccion: "",
};

type Errores = Partial<Record<keyof typeof emptyForm, string>>;

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]*$/;
const SOLO_DIGITOS = /^[0-9]*$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validar(campo: keyof typeof emptyForm, valor: string): string {
  switch (campo) {
    case "nombre":
      if (!valor.trim()) return "El nombre es obligatorio";
      if (!SOLO_LETRAS.test(valor)) return "El nombre solo puede contener letras";
      if (valor.trim().length > 100) return "El nombre no puede superar los 100 caracteres";
      return "";
    case "apellido":
      if (valor && !SOLO_LETRAS.test(valor)) return "El apellido solo puede contener letras";
      if (valor.length > 100) return "El apellido no puede superar los 100 caracteres";
      return "";
    case "ci_nit":
      if (valor && !SOLO_DIGITOS.test(valor)) return "La CI/NIT solo puede contener números";
      if (valor && (valor.length < 7 || valor.length > 12)) return "La CI/NIT debe tener entre 7 y 12 dígitos";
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

export function ClientesTable({ clientes }: { clientes: ClienteDTO[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<"nuevo" | ClienteDTO | null>(null);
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
    if (!texto) return clientes;
    return clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(texto) ||
        (c.apellido ?? "").toLowerCase().includes(texto) ||
        (c.ci_nit ?? "").toLowerCase().includes(texto) ||
        (c.telefono ?? "").includes(texto)
    );
  }, [clientes, q]);

function abrirNuevo() {
    setForm(emptyForm);
    setError(null);
    setOk(null);
    setErrores({});
    setModal("nuevo");
  }

  function abrirEditar(c: ClienteDTO) {
    setForm({
      nombre: c.nombre,
      apellido: c.apellido ?? "",
      ci_nit: c.ci_nit ?? "",
      telefono: c.telefono ?? "",
      correo: c.correo ?? "",
      direccion: c.direccion ?? "",
});
    setError(null);
    setOk(null);
    setErrores({});
    setModal(c);
  }

  const esNuevo = modal === "nuevo";
  const editando = modal !== null && !esNuevo ? (modal as ClienteDTO) : null;

  const set = (campo: keyof typeof emptyForm) => ({
    value: form[campo],
    error: !!errores[campo],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const valor = e.target.value;
      setForm((f) => ({ ...f, [campo]: valor }));
      validarCampo(campo, valor);
    },
  });

  async function toggle(c: ClienteDTO) {
    setError(null);
    setOk(null);
    const res = await fetch(`/api/clientes/${c.id_cliente}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: !c.estado }),
    });
    if (res.ok) {
      setOk(`Cliente "${c.nombre}" ${c.estado ? "desactivado" : "activado"}.`);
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
      const url = editando ? `/api/clientes/${editando.id_cliente}` : "/api/clientes";
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al guardar el cliente");
        return;
      }
      setOk(editando ? "Cliente actualizado correctamente." : "Cliente registrado correctamente.");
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
          placeholder="Buscar por nombre, CI/NIT o teléfono…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[260px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
        />
        <div className="ml-auto">
          <Button onClick={abrirNuevo}>+ Nuevo cliente</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Nombre", "CI/NIT", "Teléfono", "Correo", "Dirección", "Ventas", "Estado", "Acciones"].map((h) => (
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
                  Sin clientes que coincidan.
                </td>
              </tr>
            ) : (
              filtrados.map((c) => (
                <tr key={c.id_cliente} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {c.nombre} {c.apellido}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.ci_nit ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{c.telefono ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{c.correo ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{c.direccion ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{c.ventas}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.estado ? "green" : "red"}>{c.estado ? "Activo" : "Inactivo"}</Badge>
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

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={esNuevo ? "Nuevo cliente" : "Editar cliente"}
        wide
      >
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
<Field label="Nombre" error={errores.nombre}>
            <Input required {...set("nombre")} />
          </Field>
          <Field label="Apellido" error={errores.apellido}>
            <Input {...set("apellido")} />
          </Field>
          <Field label="CI / NIT" error={errores.ci_nit}>
            <Input inputMode="numeric" {...set("ci_nit")} />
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