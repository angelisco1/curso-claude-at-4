import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '@resttek/web-shared';

export const mesasGuard: CanActivateFn = () => {
  const role = inject(AuthStore).userRole();
  if (role === 'camarero' || role === 'manager') {
    return true;
  }
  return inject(Router).parseUrl(role === 'cocinero' ? '/cocina' : '/login');
};
