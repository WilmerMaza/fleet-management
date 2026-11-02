import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'demo',
    canActivate: [authGuard],
    loadComponent: () => import('./features/demo/demo.page').then((m) => m.DemoPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'demo' },
];
