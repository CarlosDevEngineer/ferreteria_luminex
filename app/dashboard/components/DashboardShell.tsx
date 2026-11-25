"use client";

import NextImage from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { menuFor } from "@/lib/roles";
import type { RoleArea } from "@/lib/roles";

import { Icon } from "./icons";

export function DashboardShell({
  nombre,
  rol,
  area,
  children,
}: {
  nombre: string;
  rol: string;
  area: RoleArea;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const items = menuFor(area);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isActive(href: string) {
    if (href === pathname) return true;
    if (href.startsWith("/dashboard/ventas") && pathname.startsWith("/dashboard/ventas")) return true;
    return false;
  }

  const linkClass = (href: string) =>
    `flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
      isActive(href)
        ? "bg-gray-800 text-white shadow-lg transform scale-105"
        : "text-gray-600 hover:bg-gray-200 hover:scale-105"
    }`;

  const sidebar = (
    <div className="flex h-full flex-col bg-white text-gray-800">
      <div className="border-b border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-800 shadow-md">
            <NextImage src="/LogoFerreteria.jpg" alt="Ferretería Luminex" width={40} height={40} className="h-full w-full object-cover" priority />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-gray-800">Ferretería Luminex</p>
            <p className="text-xs text-gray-500">
              {rol.charAt(0) + rol.slice(1).toLowerCase()}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={linkClass(item.href)}>
            <Icon name={item.icon} className="h-5 w-5 flex-shrink-0" />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto border-t border-gray-200 p-2">
        <div className="mb-2 flex items-center gap-3 px-3 py-2">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gray-800 text-sm font-bold text-white">
            {nombre.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-800">{nombre}</p>
            <p className="truncate text-xs text-gray-500">{rol}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-gray-600 transition-all duration-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
        >
          <Icon name="salir" className="h-5 w-5 flex-shrink-0" />
          <span className="whitespace-nowrap">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 overflow-hidden border-r border-gray-200 shadow-lg md:block">
        {sidebar}
      </aside>

      <button
        onClick={() => setOpen(true)}
        className="fixed left-4 top-4 z-40 cursor-pointer rounded-lg border border-gray-200 bg-white p-2 shadow-lg md:hidden"
        aria-label="Abrir menú"
      >
        <Icon name="menu" className="h-6 w-6 text-gray-600" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-hidden border-r border-gray-200 bg-white text-gray-800 shadow-2xl md:hidden">
            {sidebar}
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100"
              aria-label="Cerrar menú"
            >
              <Icon name="cerrar" className="h-6 w-6" />
            </button>
          </aside>
        </>
      )}

      <div className="flex w-full flex-col md:pl-72">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <p className="hidden text-sm font-medium text-gray-500 md:block">
            Módulo: {pathname.replace("/dashboard", "Dashboard").replaceAll("/", " / ")}
          </p>
          <span className="ml-auto rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
            {rol}
          </span>
        </header>

        <main className="flex-1 bg-gray-100 p-4 pt-16 md:p-8 md:pt-8">{children}</main>
      </div>
    </div>
  );
}