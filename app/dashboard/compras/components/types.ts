export type ProveedorOption = {
  id_proveedor: number;
  razon_social: string;
  estado: boolean;
};

export type ProductoCompraOption = {
  id_producto: number;
  codigo: string;
  nombre: string;
  unidad_medida: string;
  precio_compra: number;
  stock_actual: number;
};

export type CompraDetalleDTO = {
  id_detalle_compra: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  producto: { codigo: string; nombre: string };
};

export type CompraDTO = {
  id_compra: number;
  numero_factura: string | null;
  fecha_compra: string;
  tipo_comprobante: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  estado: string;
  observaciones: string | null;
  proveedor: { id_proveedor: number; razon_social: string };
  usuario: { nombre: string; apellido: string };
  detalle: CompraDetalleDTO[];
};