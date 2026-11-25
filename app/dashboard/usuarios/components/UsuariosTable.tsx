"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "../../components/Table";
import { Button, ErrorMessage, Field, Input, Modal, Select, SuccessMessage } from "../../components/ui";
import type { RolDTO, UsuarioDTO } from "./types";

const emptyForm = {
  nombre: "",
  apellido: "",
  usuario: "",
  password: "",
  id_rol: "",
  telefono: "",
correo: "",
};

type Errores = Partial<Record<keyof typeof emptyForm, string>>;

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]*$/;
const SOLO_DIGITOS = /^[0-9]*$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USUARIO = /^[A-Za-z0-9._-]{3,50}$/;

function validar(campo: keyof typeof emptyForm, valor: string, esNuevo: boolean): string {
  switch (campo) {
    case "nombre":
      if (!valor.trim()) return "El nombre es obligatorio";
      if (!SOLO_LETRAS.test(valor)) return "El nombre solo puede contener letras";
      return "";
    case "apellido":
      if (!valor.trim()) return "El apellido es obligatorio";
      if (!SOLO_LETRAS.test(valor)) return "El apellido solo puede contener letras";
      return "";
    case "usuario":
      if (!valor.trim()) return "El usuario es obligatorio";
      if (!USUARIO.test(valor)) return "El usuario debe tener entre 3 y 50 caracteres (letras, números, . _ -)";
      return "";
    case "password":
      if (esNuevo && !valor) return "La contraseña es obligatoria";
      if (valor && valor.length < 6) return "La contraseña debe tener al menos 6 caracteres";
      return "";
    case "id_rol":
      if (!valor) return "Selecciona un rol";
      return "";
    case "telefono":
      if (valor && !SOLO_DIGITOS.test(valor)) return "El teléfono solo puede contener números";
      if (valor && (valor.length < 7 || valor.length > 15)) return "El teléfono debe tener entre 7 y 15 dígitos";
      return "";
    case "correo":
      if (valor && !CORREO.test(valor.trim())) return "Ingresa un correo electrónico válido";
      return "";
  }
}

export function UsuariosTable({ usuarios, roles }: { usuarios: UsuarioDTO[]; roles: RolDTO[] }) {
  const router = useRouter();
  const [modal, setModal] = useState<"nuevo" | UsuarioDTO | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
const [saving, setSaving] = useState(false);
  const [errores, setErrores] = useState<Errores>({});

  const campos = Object.keys(emptyForm) as (keyof typeof emptyForm)[];

  function validarCampo(campo: keyof typeof emptyForm, valor: string) {
    const mensaje = validar(campo, valor, modal === "nuevo");
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  function abrirNuevo() {
    setForm({ ...emptyForm, id_rol: roles[0]?.id_rol?.toString() ?? "" });
    setError(null);
    setOk(null);
    setErrores({});
    setModal("nuevo");
  }

  function abrirEditar(u: UsuarioDTO) {
    setForm({
      nombre: u.nombre,
      apellido: u.apellido,
      usuario: u.usuario,
      password: "",
      id_rol: String(u.rol.id_rol),
      telefono: u.telefono ?? "",
      correo: u.correo ?? "",
    });
    setError(null);
    setOk(null);
    setErrores({});
    setModal(u);
  }

  const esNuevo = modal === "nuevo";
  const editando = modal !== null && !esNuevo ? (modal as UsuarioDTO) : null;

  const set = (campo: keyof typeof emptyForm) => ({
    value: form[campo],
    error: !!errores[campo],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const valor = e.target.value;
      setForm((f) => ({ ...f, [campo]: valor }));
      validarCampo(campo, valor);
    },
  });

  async function toggle(u: UsuarioDTO) {
    setError(null);
    setOk(null);
    const res = await fetch(`/api/usuarios/${u.id_usuario}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: !u.estado }),
    });
    if (res.ok) {
      setOk(`Usuario "${u.usuario}" ${u.estado ? "desactivado" : "activado"}.`);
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
      const url = editando ? `/api/usuarios/${editando.id_usuario}` : "/api/usuarios";
      const method = editando ? "PUT" : "POST";
      const body = { ...form, password: form.password || undefined };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Error al guardar el usuario");
        return;
      }
      setOk(editando ? "Usuario actualizado correctamente." : "Usuario registrado correctamente.");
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

      <div className="flex justify-end">
        <Button onClick={abrirNuevo}>+ Nuevo usuario</Button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="tabla-cabecera bg-gray-800">
              {["Nombre", "Usuario", "Rol", "Teléfono", "Correo", "Estado", "Acciones"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {usuarios.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  Sin usuarios registrados.
                </td>
              </tr>
            ) : (
              usuarios.map((u) => (
                <tr key={u.id_usuario} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {u.nombre} {u.apellido}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{u.usuario}</td>
                  <td className="px-4 py-3">
                    <Badge tone={u.rol.nombre === "ADMINISTRADOR" ? "amber" : "slate"}>{u.rol.nombre}</Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.telefono ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{u.correo ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={u.estado ? "green" : "red"}>{u.estado ? "Activo" : "Inactivo"}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="soft" className="px-3 py-1 text-xs" onClick={() => abrirEditar(u)}>
                        Editar
                      </Button>
                      <Button
                        variant={u.estado ? "dangerSoft" : "success"}
                        className="px-3 py-1 text-xs"
                        onClick={() => toggle(u)}
                      >
                        {u.estado ? "Desactivar" : "Activar"}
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
        title={esNuevo ? "Nuevo usuario" : `Editar usuario: ${editando?.usuario}`}
        wide
      >
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
<Field label="Nombre" error={errores.nombre}>
            <Input required {...set("nombre")} />
          </Field>
          <Field label="Apellido" error={errores.apellido}>
            <Input required {...set("apellido")} />
          </Field>
          <Field label="Usuario" error={errores.usuario}>
            <Input required {...set("usuario")} />
          </Field>
          <Field label={esNuevo ? "Contraseña" : "Nueva contraseña (opcional)"} error={errores.password}>
            <Input type="password" required={esNuevo} {...set("password")} />
          </Field>
          <Field label="Rol" error={errores.id_rol}>
            <Select required {...set("id_rol")}>
              {roles.map((r) => (
                <option key={r.id_rol} value={r.id_rol}>
                  {r.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Teléfono" error={errores.telefono}>
            <Input inputMode="numeric" {...set("telefono")} />
          </Field>
          <Field label="Correo" error={errores.correo}>
            <Input type="email" {...set("correo")} />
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