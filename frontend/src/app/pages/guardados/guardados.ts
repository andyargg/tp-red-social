import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../core/errores';
import { Publicacion } from '../../core/publicacion';
import { PublicacionesService } from '../../core/publicaciones.service';
import { Icono } from '../../shared/icono';
import { PluralPipe } from '../../shared/pipes/plural.pipe';
import { PublicacionCard } from '../../shared/publicacion/publicacion';

const POR_PAGINA = 5;

@Component({
  selector: 'app-guardados',
  imports: [RouterLink, Icono, PublicacionCard, PluralPipe],
  templateUrl: './guardados.html',
  styleUrls: ['../vacio.scss', '../publicaciones/publicaciones.scss'],
})
export class Guardados {
  private readonly servicio = inject(PublicacionesService);

  protected readonly pagina = signal(1);
  protected readonly publicaciones = signal<Publicacion[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / POR_PAGINA)));

  constructor() {
    this.recargar();
  }

  protected irA(pagina: number) {
    this.pagina.set(pagina);
    this.recargar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected alActualizar(publicacion: Publicacion) {
    if (!publicacion.guardadaYo) this.recargar();
  }

  protected recargar() {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.guardadas((this.pagina() - 1) * POR_PAGINA, POR_PAGINA).subscribe({
      next: ({ publicaciones, total }) => {
        if (!publicaciones.length && this.pagina() > 1) {
          this.pagina.update((p) => p - 1);
          this.recargar();
          return;
        }
        this.publicaciones.set(publicaciones);
        this.total.set(total);
        this.cargando.set(false);
      },
      error: (error) => {
        this.error.set(mensajeDeError(error));
        this.cargando.set(false);
      },
    });
  }
}
