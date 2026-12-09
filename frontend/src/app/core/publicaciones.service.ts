import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Comentario,
  Orden,
  PaginaComentarios,
  PaginaCompartidas,
  PaginaPublicaciones,
  Publicacion,
} from './publicacion';

export interface FiltrosPublicaciones {
  orden?: Orden;
  usuario?: string;
  offset?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class PublicacionesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/publicaciones`;

  listar(filtros: FiltrosPublicaciones): Observable<PaginaPublicaciones> {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, valor]) => valor !== undefined),
    );
    return this.http.get<PaginaPublicaciones>(this.url, { params });
  }

  obtener(id: string): Observable<Publicacion> {
    return this.http.get<Publicacion>(`${this.url}/${id}`);
  }

  crear(datos: FormData): Observable<Publicacion> {
    return this.http.post<Publicacion>(this.url, datos);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  darMeGusta(id: string): Observable<Publicacion> {
    return this.http.post<Publicacion>(`${this.url}/${id}/me-gusta`, null);
  }

  quitarMeGusta(id: string): Observable<Publicacion> {
    return this.http.delete<Publicacion>(`${this.url}/${id}/me-gusta`);
  }


  //posts y get de guardados
  guardar(id: string): Observable<Publicacion> {
    return this.http.post<Publicacion>(`${this.url}/${id}/guardar`, null);
  }

  quitarGuardado(id: string): Observable<Publicacion> {
    return this.http.post<Publicacion>(`${this.url}/${id}/quitar-guardado`, null);
  }

  guardadas(offset: number, limit: number): Observable<PaginaPublicaciones> {
    return this.http.get<PaginaPublicaciones>(`${this.url}/guardadas`, {
      params: { offset, limit },
    });
  }

  compartir(id: string, usuario: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/compartir`, { usuario });
  }

  compartidas(offset: number, limit: number): Observable<PaginaCompartidas> {
    return this.http.get<PaginaCompartidas>(`${this.url}/compartidas`, {
      params: { offset, limit },
    });
  }

  comentarios(id: string, offset = 0, limit = 10): Observable<PaginaComentarios> {
    return this.http.get<PaginaComentarios>(`${this.url}/${id}/comentarios`, {
      params: { offset, limit },
    });
  }

  comentar(id: string, mensaje: string): Observable<Comentario> {
    return this.http.post<Comentario>(`${this.url}/${id}/comentarios`, { mensaje });
  }

  editarComentario(id: string, comentarioId: string, mensaje: string): Observable<Comentario> {
    return this.http.put<Comentario>(`${this.url}/${id}/comentarios/${comentarioId}`, {
      mensaje,
    });
  }
}
