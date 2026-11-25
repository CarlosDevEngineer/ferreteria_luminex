export type ClienteOption = {
  id_cliente: number;
  nombre: string;
  apellido: string | null;
  ci_nit: string | null;
  telefono: string | null;
};

export type ProductoOption = {
  id_producto: number;
  codigo: string;
  nombre: string;
  unidad_medida: string;
  precio_venta: number;
  stock_actual: number;
  estado: boolean;
};

export type VentaDetalleDTO = {
  id_detalle_venta: number;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
  subtotal: number;
  producto: { id_producto: number; codigo: string; nombre: string };
};

export type VentaDTO = {
  id_venta: number;
  numero_factura: string | null;
  fecha_venta: string;
  metodo_pago: string;
  tipo_comprobante: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  estado: string;
  observaciones: string | null;
  cliente: {
    id_cliente: number;
    nombre: string;
    apellido: string | null;
    ci_nit: string | null;
    telefono: string | null;
  } | null;
  usuario: { nombre: string; apellido: string };
  detalle: VentaDetalleDTO[];
};

export type ReciboLinea = {
  cantidad: number;
  precio_unitario: number;
  descuento: number;
  subtotal: number;
  codigo: string;
  producto: string;
};

export type ReciboData = {
  numero: string;
  tipo_comprobante: string;
  fecha: string;
  cliente: string | null;
  ci_nit: string | null;
  telefono: string | null;
  usuario: string;
  metodo_pago: string;
  estado: string;
  subtotal: number;
  descuento: number;
  total: number;
  observaciones: string | null;
  detalle: ReciboLinea[];
};

/** Respuesta de POST /api/ventas: los Decimal de Prisma llegan como string en JSON. */
export type VentaCreadaDTO = {
  id_venta: number;
  numero_factura: string | null;
  fecha_venta: string;
  metodo_pago: string;
  tipo_comprobante: string | null;
  subtotal: number | string;
  descuento: number | string;
  total: number | string;
  estado: string;
  observaciones: string | null;
  clientes: { nombre: string; apellido: string | null; ci_nit: string | null; telefono: string | null } | null;
  usuarios: { nombre: string; apellido: string };
  detalle_venta: {
    cantidad: number;
    precio_unitario: number | string;
    descuento: number | string;
    subtotal: number | string;
    productos: { codigo: string; nombre: string };
  }[];
};