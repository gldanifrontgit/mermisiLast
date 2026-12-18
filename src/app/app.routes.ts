import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'auth',
    canActivate: [guestGuard],
    title: 'ბჭე · SANGUIS',
    loadComponent: () => import('./features/auth/auth-page').then((m) => m.AuthPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'სავანე · SANGUIS',
        loadComponent: () => import('./features/sanctum/sanctum-page').then((m) => m.SanctumPage),
      },
      {
        path: 'realms',
        title: 'სამეფოები · SANGUIS',
        loadComponent: () => import('./features/realms/realms-page').then((m) => m.RealmsPage),
      },
      {
        path: 'realms/:id',
        title: 'სამეფო · SANGUIS',
        loadComponent: () => import('./features/realms/realm-detail-page').then((m) => m.RealmDetailPage),
      },
      {
        path: 'bestiary',
        title: 'ბესტიარი · SANGUIS',
        loadComponent: () => import('./features/bestiary/bestiary-page').then((m) => m.BestiaryPage),
      },
      {
        path: 'grimoire',
        title: 'გრიმუარი · SANGUIS',
        loadComponent: () => import('./features/grimoire/grimoire-page').then((m) => m.GrimoirePage),
      },
      {
        path: 'chronicles',
        title: 'ქრონიკები · SANGUIS',
        loadComponent: () => import('./features/chronicles/chronicles-page').then((m) => m.ChroniclesPage),
      },
      {
        path: 'profile',
        title: 'პროფილი · SANGUIS',
        loadComponent: () => import('./features/profile/profile-page').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: '**',
    title: 'დაკარგული სიცარიელეში · SANGUIS',
    loadComponent: () => import('./features/void/void-page').then((m) => m.VoidPage),
  },
];
