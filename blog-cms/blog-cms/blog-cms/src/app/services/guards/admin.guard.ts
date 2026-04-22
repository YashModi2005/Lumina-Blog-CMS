import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);

  const role = sessionStorage.getItem('role');

  if (role !== 'admin') {
    router.navigate(['/']);
    return false;
  }

  return true;
};
