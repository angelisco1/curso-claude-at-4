import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import { CartStore } from '../store/cart.store'

/** La carta de un restaurante solo es accesible con una mesa elegida en ese restaurante. */
export const tableSelectedGuard: CanActivateFn = route => {
  const restaurantId = route.paramMap.get('id')
  const cart = inject(CartStore)
  if (restaurantId && cart.tableId() && cart.tableRestaurantId() === restaurantId) {
    return true
  }
  return inject(Router).createUrlTree(['/restaurants', restaurantId, 'table'])
}
