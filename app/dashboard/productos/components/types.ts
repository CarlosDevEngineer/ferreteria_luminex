export type CategoriaDTO = {
  id_categoria: number;
  nombre: string;
  estado: boolean;
};

export type ProveedorDTO = {
  id_proveedor: number;
  razon_social: string;
  estado: boolean;
};

export type InventarioDTO = {
  id_inventario: number;
  stock_actual: number;
  stock_minimo: number;
  ubicacion: string | null;
};

export type ProductoDTO = {
  id_producto: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  unidad_medida: string;
  precio_compra: number;
  precio_venta: number;
  stock_minimo: number;
  estado: boolean;
  fecha_registro: string;
  categoria: CategoriaDTO;
  proveedor: ProveedorDTO;
  inventario: InventarioDTO | null;
};