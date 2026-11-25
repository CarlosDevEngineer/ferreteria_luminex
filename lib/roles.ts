export const ADMIN_ROLES = ["ADMINISTRADOR", "ADMINISTRATIVO"];

export type RoleArea = "administrador" | "vendedor";

export function roleArea(rol: string): RoleArea {
  return ADMIN_ROLES.includes(rol) ? "administrador" : "vendedor";
}

export type MenuIconName =
  | "inicio"
  | "ventas"
  | "productos"
  | "clientes"
  | "inventario"
  | "categorias"
  | "compras"
  | "proveedores"
  | "usuarios"
  | "reportes";

export type MenuItem = {
  href: string;
  label: string;
  icon: MenuIconName;
  area: RoleArea | "ambos";
};

export const MENU: MenuItem[] = [
  { href: "/dashboard/administrador", label: "Inicio", icon: "inicio", area: "administrador" },
  { href: "/dashboard/vendedor", label: "Inicio", icon: "inicio", area: "vendedor" },
  { href: "/dashboard/ventas", label: "Ventas", icon: "ventas", area: "ambos" },
  { href: "/dashboard/productos", label: "Productos", icon: "productos", area: "ambos" },
  { href: "/dashboard/clientes", label: "Clientes", icon: "clientes", area: "ambos" },
  { href: "/dashboard/inventario", label: "Inventario", icon: "inventario", area: "ambos" },
  { href: "/dashboard/categorias", label: "Categorías", icon: "categorias", area: "administrador" },
  { href: "/dashboard/compras", label: "Compras", icon: "compras", area: "administrador" },
  { href: "/dashboard/proveedores", label: "Proveedores", icon: "proveedores", area: "administrador" },
  { href: "/dashboard/usuarios", label: "Usuarios", icon: "usuarios", area: "administrador" },
  { href: "/dashboard/reportes", label: "Reportes", icon: "reportes", area: "administrador" },
];

export function menuFor(area: RoleArea): MenuItem[] {
  return MENU.filter((item) => item.area === "ambos" || item.area === area);
}