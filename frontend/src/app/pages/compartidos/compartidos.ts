import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { mensajeDeError } from '../../core/errores';
import { Compartida } from '../../core/publicacion';
import { PublicacionesService } from '../../core/publicaciones.service';
import { Avatar } from '../../shared/avatar';
import { Icono } from '../../shared/icono';
import { NombreCompletoPipe } from '../../shared/pipes/nombre-completo.pipe';
import { PluralPipe } from '../../shared/pipes/plural.pipe';
import { PublicacionCard } from '../../shared/publicacion/publicacion';

const POR_PAGINA = 5;

@Component({
  selector: 'app-compartidos',
  imports: [DatePipe, Avatar, Icono, NombreCompletoPipe, PluralPipe, PublicacionCard],
  templateUrl: './compartidos.html',
  styleUrls: ['../vacio.scss', '../publicaciones/publicaciones.scss', './compartidos.scss'],
})
export class Compartidos {
  private readonly servicio = inject(PublicacionesService);

  protected readonly pagina = signal(1);
  protected readonly compartidas = signal<Compartida[]>([]);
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

  protected recargar() {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.compartidas((this.pagina() - 1) * POR_PAGINA, POR_PAGINA).subscribe({
      next: ({ compartidas, total }) => {
        if (!compartidas.length && this.pagina() > 1) {
          this.pagina.update((p) => p - 1);
          this.recargar();
          return;
        }
        this.compartidas.set(compartidas);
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
