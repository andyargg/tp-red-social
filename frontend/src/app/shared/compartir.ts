import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { mensajeDeError } from '../core/errores';
import { Autor } from '../core/publicacion';
import { PublicacionesService } from '../core/publicaciones.service';
import { UsuariosService } from '../core/usuarios.service';
import { Avatar } from './avatar';
import { ModalService } from './modal/modal.service';
import { NombreCompletoPipe } from './pipes/nombre-completo.pipe';

@Component({
  selector: 'app-compartir',
  imports: [Avatar, NombreCompletoPipe],
  template: `
    <dialog #dialogo (close)="cerrado.emit()">
      <h2>Compartir publicación</h2>
      <input
        type="search"
        placeholder="Buscar por nombre o usuario"
        aria-label="Buscar usuario"
        [value]="texto()"
        (input)="texto.set($any($event.target).value)"
      />
      <ul>
        @for (u of filtrados(); track u._id) {
          <li>
            <button
              type="button"
              class="secondary"
              (click)="compartirCon(u)"
              [disabled]="enviando()"
            >
              <app-avatar [nombre]="u | nombreCompleto" [imagen]="u.imagenPerfil" tamanio="sm" />
              <span>
                <strong>{{ u | nombreCompleto }}</strong>
                <small class="meta">{{ '@' + u.nombreUsuario }}</small>
              </span>
            </button>
          </li>
        } @empty {
          <li class="meta">No se encontraron usuarios.</li>
        }
      </ul>
      <div class="dialog-actions">
        <button type="button" class="secondary" (click)="cerrar()">Cancelar</button>
      </div>
    </dialog>
  `,
  styles: `
    h2 {
      margin: 0 0 1rem;
    }
    input {
      width: 100%;
    }
    ul {
      list-style: none;
      margin: 0.75rem 0 0;
      padding: 0;
      max-height: 18rem;
      overflow-y: auto;
    }
    li + li {
      margin-top: 0.4rem;
    }
    li button {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
      text-align: left;
    }
    li span {
      display: flex;
      flex-direction: column;
    }
  `,
})
export class Compartir {
  private readonly usuariosServicio = inject(UsuariosService);
  private readonly publicaciones = inject(PublicacionesService);
  private readonly modal = inject(ModalService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  readonly publicacion = input.required<string>();
  readonly cerrado = output();
  readonly compartida = output();

  protected readonly usuarios = signal<Autor[]>([]);
  protected readonly texto = signal('');
  protected readonly enviando = signal(false);
  protected readonly filtrados = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    return this.usuarios().filter((u) =>
      `${u.nombre} ${u.apellido} ${u.nombreUsuario}`.toLowerCase().includes(texto),
    );
  });

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
    this.usuariosServicio.paraCompartir().subscribe((usuarios) => this.usuarios.set(usuarios));
  }

  protected compartirCon(usuario: Autor) {
    this.enviando.set(true);
    this.publicaciones.compartir(this.publicacion(), usuario._id).subscribe({
      next: () => {
        this.compartida.emit();
        this.cerrar();
        this.modal.abrir({
          tipo: 'exito',
          titulo: 'Publicación compartida',
          mensaje: `Le compartiste la publicación a @${usuario.nombreUsuario}.`,
        });
      },
      error: (error) => {
        this.cerrar();
        this.modal.abrir({
          tipo: 'error',
          titulo: 'No se pudo compartir',
          mensaje: mensajeDeError(error),
        });
      },
    });
  }

  protected cerrar() {
    this.dialogo().nativeElement.close();
  }
}
