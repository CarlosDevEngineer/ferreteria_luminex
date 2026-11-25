export type RolDTO = {
  id_rol: number;
  nombre: string;
  descripcion: string | null;
};

export type UsuarioDTO = {
  id_usuario: number;
  nombre: string;
  apellido: string;
  usuario: string;
  telefono: string | null;
  correo: string | null;
  estado: boolean;
  rol: { id_rol: number; nombre: string };
};