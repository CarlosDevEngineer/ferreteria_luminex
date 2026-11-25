export type ResumenVentas = {
  cantidad: number;
  subtotal: number;
  descuento: number;
  total: number;
  ticket_promedio: number;
  productos_vendidos: number;
};

export type ResumenCompras = {
  cantidad: number;
  subtotal: number;
  descuento: number;
  total: number;
};

export type ResumenInventario = {
  productos: number;
  unidades: number;
  valor_costo: number;
  valor_venta: number;
  utilidad_potencial: number;
  stock_bajo: number;
};

export type FilaDia = { dia: string; cantidad: number; total: number };

export type FilaProducto = {
  codigo: string;
  producto: string;
  cantidad: number;
  total: number;
};

export type FilaVendedor = { vendedor: string; cantidad: number; total: number };

export type FilaMetodoPago = { metodo: string; cantidad: number; total: number };

export type FilaProveedor = { proveedor: string; compras: number; total: number };

export type VentaFila = {
  numero_factura: string | null;
  fecha_venta: string;
  metodo_pago: string;
  subtotal: number;
  descuento: number;
  total: number;
  cliente: string;
  usuario: string;
  items: number;
};

export type CompraFila = {
  numero_factura: string | null;
  fecha_compra: string;
  subtotal: number;
  descuento: number;
  total: number;
  proveedor: string;
  usuario: string;
  items: number;
};

export type ProductoInventarioFila = {
  codigo: string;
  nombre: string;
  unidad_medida: string;
  stock_actual: number;
  stock_minimo: number;
  precio_compra: number;
  precio_venta: number;
  valor: number;
  bajo: boolean;
};

export type ReporteDatos = {
  tipo: "ventas" | "compras" | "inventario";
  desde: string;
  hasta: string;
  ventas: VentaFila[];
  compras: CompraFila[];
  productos: ProductoInventarioFila[];
  resumenVentas: ResumenVentas | null;
  resumenCompras: ResumenCompras | null;
  resumenInventario: ResumenInventario | null;
  porDia: FilaDia[];
  porProducto: FilaProducto[];
  porVendedor: FilaVendedor[];
  porMetodoPago: FilaMetodoPago[];
  porProveedor: FilaProveedor[];
};
