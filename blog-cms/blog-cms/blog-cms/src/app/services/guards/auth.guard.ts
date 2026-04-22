import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);

  const isLoggedIn = !!sessionStorage.getItem('role');

  if (!isLoggedIn) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};
