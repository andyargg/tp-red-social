import { Usuario } from './usuario';

export type Autor = Pick<Usuario, '_id' | 'nombre' | 'apellido' | 'nombreUsuario' | 'imagenPerfil'>;

export type Orden = 'fecha' | 'meGusta' | 'guardados' | 'compartidos';

export interface Publicacion {
  _id: string;
  autor: Autor;
  titulo: string;
  mensaje: string;
  imagen: string | null;
  cantidadMeGusta: number;
  meGustaYo: boolean;
  cantidadGuardados: number;
  guardadaYo: boolean;
  cantidadCompartidos: number;
  cantidadComentarios: number;
  createdAt: string;
}

export interface Comentario {
  _id: string;
  autor: Autor;
  mensaje: string;
  modificado: boolean;
  createdAt: string;
}

export interface Pagina {
  total: number;
  offset: number;
  limit: number;
}

export interface PaginaPublicaciones extends Pagina {
  publicaciones: Publicacion[];
}

export interface Compartida {
  _id: string;
  publicacion: Publicacion;
  deUsuario: Autor;
  createdAt: string;
}

export interface PaginaCompartidas extends Pagina {
  compartidas: Compartida[];
}

export interface PaginaComentarios extends Pagina {
  comentarios: Comentario[];
}
