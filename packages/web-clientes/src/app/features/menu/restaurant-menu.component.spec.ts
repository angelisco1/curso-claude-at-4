import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { provideRouter } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { of } from 'rxjs'
import { RestaurantMenuComponent } from './restaurant-menu.component'
import { DishService } from '../../core/services/dish.service'
import { RestaurantService } from '../../core/services/restaurant.service'
import { CartStore } from '../../core/store/cart.store'

describe('RestaurantMenuComponent', () => {
  it('muestra la mesa elegida en la cabecera', async () => {
    sessionStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{ path: 'restaurants/:id', component: RestaurantMenuComponent }]),
        { provide: DishService, useValue: { getByRestaurant: () => of([]) } },
        { provide: RestaurantService, useValue: { getById: () => of({ id: 'rest-1', name: 'El Gourmet' }) } }
      ]
    })
    TestBed.inject(CartStore).selectTable('rest-1', 't5', 5)
    const harness = await RouterTestingHarness.create('/restaurants/rest-1')
    harness.detectChanges()
    await harness.fixture.whenStable()
    const header = (harness.routeNativeElement as HTMLElement).querySelector('.page-header')
    expect(header?.textContent).toContain('Mesa M5')
  })
})
