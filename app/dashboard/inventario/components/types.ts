export type InventarioDTO = {
  id_inventario: number;
  id_producto: number;
  codigo: string;
  nombre: string;
  estado: boolean;
  stock_actual: number;
  stock_minimo: number;
  ubicacion: string | null;
  fecha_actualizacion: string;
};