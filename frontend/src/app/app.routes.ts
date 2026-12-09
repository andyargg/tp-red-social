import { Routes } from '@angular/router';
import { adminGuard, invitadoGuard, sesionGuard } from './core/guards';
import { Shell } from './layout/shell';

export const routes: Routes = [
  {
    path: 'cargando',
    title: 'Cargando · Socialito',
    loadComponent: () => import('./pages/cargando/cargando').then((m) => m.Cargando),
  },
  {
    path: 'login',
    title: 'Ingresar · Socialito',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'registro',
    title: 'Crear cuenta · Socialito',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
  },
  {
    path: '',
    component: Shell,
    canActivate: [sesionGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'publicaciones' },
      {
        path: 'publicaciones',
        title: 'Publicaciones · Socialito',
        loadComponent: () =>
          import('./pages/publicaciones/publicaciones').then((m) => m.Publicaciones),
      },
      {
        path: 'publicaciones/:id',
        title: 'Publicación · Socialito',
        loadComponent: () =>
          import('./pages/publicacion/publicacion-detalle').then((m) => m.PublicacionDetalle),
      },
      {
        path: 'guardados',
        title: 'Guardados · Socialito',
        loadComponent: () => import('./pages/guardados/guardados').then((m) => m.Guardados),
      },
      {
        path: 'compartidos',
        title: 'Compartidos · Socialito',
        loadComponent: () => import('./pages/compartidos/compartidos').then((m) => m.Compartidos),
      },
      {
        path: 'mi-perfil',
        title: 'Mi perfil · Socialito',
        loadComponent: () => import('./pages/mi-perfil/mi-perfil').then((m) => m.MiPerfil),
      },
      {
        path: 'dashboard',
        canActivate: [adminGuard],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
          {
            path: 'usuarios',
            title: 'Usuarios · Socialito',
            loadComponent: () =>
              import('./pages/dashboard/usuarios/dashboard-usuarios').then(
                (m) => m.DashboardUsuarios,
              ),
          },
          {
            path: 'estadisticas',
            title: 'Estadísticas · Socialito',
            loadComponent: () =>
              import('./pages/dashboard/estadisticas/dashboard-estadisticas').then(
                (m) => m.DashboardEstadisticas,
              ),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
