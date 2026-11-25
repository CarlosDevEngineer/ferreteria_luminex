export type ClienteDTO = {
  id_cliente: number;
  nombre: string;
  apellido: string | null;
  ci_nit: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  estado: boolean;
  ventas: number;
};