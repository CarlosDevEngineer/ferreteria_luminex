export type ProveedorDTO = {
  id_proveedor: number;
  razon_social: string;
  contacto: string | null;
  nit: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  estado: boolean;
  compras: number;
};