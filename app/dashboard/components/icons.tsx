import type { MenuIconName } from "@/lib/roles";

export type IconName =
  | MenuIconName
  | "menu"
  | "cerrar"
  | "salir"
  | "usuario"
  | "candado"
  | "alerta"
  | "ojo"
  | "ojo-cerrado";

const PATHS: Record<IconName, React.ReactNode> = {
  inicio: (
    <>
      <path d="M3 10.4 12 3.2l9 7.2" />
      <path d="M5.2 9.2V20.8h13.6V9.2" />
      <path d="M9.6 20.8v-5.6h4.8v5.6" />
    </>
  ),
  ventas: (
    <>
      <circle cx="9.5" cy="19.5" r="1.4" />
      <circle cx="17.5" cy="19.5" r="1.4" />
      <path d="M2.5 3.5h2.6l2.3 11a1.8 1.8 0 0 0 1.8 1.4h8.5a1.8 1.8 0 0 0 1.8-1.4l1.1-5.5H6.4" />
    </>
  ),
  productos: (
    <>
      <path d="m12 2.9 8 4.2v9.8l-8 4.2-8-4.2V7.1l8-4.2Z" />
      <path d="m4 7.1 8 4.2 8-4.2" />
      <path d="M12 11.3v9.8" />
    </>
  ),
  clientes: (
    <>
      <circle cx="9.5" cy="8.2" r="3.3" />
      <path d="M3.6 20.2a6 6 0 0 1 11.8 0" />
      <path d="M16.2 5.3a3.3 3.3 0 0 1 0 5.9" />
      <path d="M17.4 14.6a6 6 0 0 1 3 5.6" />
    </>
  ),
  inventario: (
    <>
      <rect x="2.8" y="3.6" width="18.4" height="4.2" rx="1" />
      <path d="M5.2 7.8v11.6a1.4 1.4 0 0 0 1.4 1.4h10.8a1.4 1.4 0 0 0 1.4-1.4V7.8" />
      <path d="M10 12.4h4" />
    </>
  ),
  categorias: (
    <>
      <path d="M20.7 13.4 13.4 20.7a2 2 0 0 1-2.8 0L3 13.2V3h10.2l7.5 7.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="7.6" cy="7.6" r="1.3" />
    </>
  ),
  compras: (
    <>
      <path d="M4.9 7.8h14.2l-1 12.4H5.9l-1-12.4Z" />
      <path d="M9 7.8V6a3 3 0 0 1 6 0v1.8" />
    </>
  ),
  proveedores: (
    <>
      <path d="M2.5 6.6h10.9v9.2H2.5z" />
      <path d="M13.4 9.6h4l3.1 3.1v3.1h-7.1V9.6Z" />
      <circle cx="6.6" cy="18" r="1.8" />
      <circle cx="17.4" cy="18" r="1.8" />
    </>
  ),
  usuarios: (
    <>
      <path d="M12 3.2 5 6.1v5.5c0 4.2 2.9 8.1 7 9.5 4.1-1.4 7-5.3 7-9.5V6.1l-7-2.9Z" />
      <path d="m9.1 12 2.1 2.1 3.9-3.9" />
    </>
  ),
  reportes: (
    <>
      <path d="M4 3.6v16.8h16.4" />
      <rect x="7" y="12" width="3.2" height="5" rx="0.6" />
      <rect x="12.4" y="7.6" width="3.2" height="9.4" rx="0.6" />
      <rect x="17.8" y="14.2" width="3.2" height="2.8" rx="0.6" />
    </>
  ),
  menu: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </>
  ),
  cerrar: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  salir: (
    <>
      <path d="M17 16l4-4m0 0-4-4m4 4H7" />
      <path d="M13 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </>
  ),
  candado: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  alerta: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </>
  ),
  ojo: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "ojo-cerrado": (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a17.8 17.8 0 0 1-3.4 4.1" />
      <path d="M6.4 7.9A17.6 17.6 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 4.3-1" />
      <path d="M9.9 10a3 3 0 0 0 4.1 4.1" />
    </>
  ),
};

export function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}