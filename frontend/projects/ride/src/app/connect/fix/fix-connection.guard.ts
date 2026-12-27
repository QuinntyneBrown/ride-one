import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { BLUETOOTH_SUPPORT } from '@telo/api';

/**
 * Fix Connection's guard (L2-188 AC14): in a blocked browser, or with Bluetooth off, Connect Bike opens instead, which
 * says why. Asked once, as the address opens; step 4 has the rider switch Bluetooth off and on, and they stay.
 */
export const fixConnectionGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const state = await inject(BLUETOOTH_SUPPORT).recheck();
  return state === 'ready' ? true : router.createUrlTree(['/connect']);
};
