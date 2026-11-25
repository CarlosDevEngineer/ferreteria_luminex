"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { Icon } from "@/app/dashboard/components/icons";

export default function LoginForm() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<{ usuario?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  function validarCampo(campo: "usuario" | "password", valor: string) {
    const mensaje =
      campo === "usuario"
        ? !valor.trim()
          ? "Ingresa tu usuario"
          : valor.trim().length < 3
            ? "El usuario debe tener al menos 3 caracteres"
            : ""
        : !valor
          ? "Ingresa tu contraseña"
          : valor.length < 6
            ? "La contraseña debe tener al menos 6 caracteres"
            : "";
    setErrores((e) => ({ ...e, [campo]: mensaje }));
    return mensaje;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const fallos = [validarCampo("usuario", usuario), validarCampo("password", password)];
    if (fallos.some(Boolean)) return;
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Error al iniciar sesión");
        setLoading(false);
        return;
      }

      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full max-w-lg flex-col justify-center rounded-3xl border border-gray-200 bg-white p-8 shadow-2xl md:p-12">
      <div className="mb-8 text-center md:mb-10">
        <div className="mb-4 inline-flex h-28 w-28 items-center justify-center overflow-hidden rounded-full shadow-2xl ring-4 ring-gray-300 md:h-32 md:w-32">
          <Image
            src="/LogoFerreteria.jpg"
            alt="Ferretería Luminex"
            width={128}
            height={128}
            priority
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 md:text-4xl">Ferretería Luminex</h1>
        <p className="mt-2 text-base font-medium text-gray-600">Bienvenido al sistema</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="usuario" className="mb-2 block text-sm font-semibold text-gray-700">
            Usuario
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Icon name="usuario" className="h-5 w-5 text-gray-400" />
            </div>
            <input
              id="usuario"
              suppressHydrationWarning
              type="text"
              required
              autoComplete="username"
              value={usuario}
              onChange={(e) => {
                const valor = e.target.value;
                setUsuario(valor);
                setError("");
                validarCampo("usuario", valor);
              }}
              className={`w-full rounded-xl border bg-white py-4 pl-12 pr-4 text-lg text-gray-800 transition-all focus:outline-none focus:ring-2 ${errores.usuario ? "border-red-400 focus:border-red-500 focus:ring-red-400" : "border-gray-300 focus:border-transparent focus:ring-gray-800"}`}
              placeholder="Tu nombre de usuario"
            />
          </div>
          {errores.usuario && <p className="mt-1 text-sm text-red-500">{errores.usuario}</p>}
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-semibold text-gray-700">
            Contraseña
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Icon name="candado" className="h-5 w-5 text-gray-400" />
            </div>
            <input
              id="password"
              suppressHydrationWarning
              type={verPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                const valor = e.target.value;
                setPassword(valor);
                setError("");
                validarCampo("password", valor);
              }}
              className={`w-full rounded-xl border bg-white py-4 pl-12 pr-12 text-lg text-gray-800 transition-all focus:outline-none focus:ring-2 ${errores.password ? "border-red-400 focus:border-red-500 focus:ring-red-400" : "border-gray-300 focus:border-transparent focus:ring-gray-800"}`}
              placeholder="••••••••"
            />
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              title={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-4 text-gray-400 transition-colors hover:text-gray-700"
            >
              <Icon name={verPassword ? "ojo-cerrado" : "ojo"} className="h-5 w-5" />
            </button>
          </div>
          {errores.password && <p className="mt-1 text-sm text-red-500">{errores.password}</p>}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
            <Icon name="alerta" className="h-5 w-5 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <button
          type="submit"
          suppressHydrationWarning
          disabled={loading}
          className="w-full cursor-pointer rounded-xl bg-gray-800 px-6 py-4 text-lg font-bold text-white transition-all hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Iniciando..." : "Iniciar Sesión"}
        </button>
      </form>
    </div>
  );
}