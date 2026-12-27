import type { Routes } from '@angular/router';
import { MONOTONIC_TIME } from '@telo/api';
import { fixConnectionGuard } from './fix-connection.guard';

/** Fix Connection's route and what only it needs, loaded when it is opened (ADR 0051). */
export const fixConnectionRoutes: Routes = [
  {
    path: '',
    title: 'Fix the connection · Telo Ride 1',
    canActivate: [fixConnectionGuard],
    providers: [
      // The bike's minute without power, read from the clock (L2-190 AC2).
      { provide: MONOTONIC_TIME, useValue: { now: () => performance.now() } },
    ],
    loadComponent: () => import('./fix-connection-page'),
  },
];
