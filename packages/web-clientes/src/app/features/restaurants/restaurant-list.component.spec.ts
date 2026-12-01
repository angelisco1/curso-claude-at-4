import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { provideRouter } from '@angular/router'
import { of } from 'rxjs'
import { LucideAngularModule, Utensils } from 'lucide-angular'
import { authGuard } from '@resttek/web-shared'
import { RestaurantListComponent } from './restaurant-list.component'
import { RestaurantService } from '../../core/services/restaurant.service'
import { Restaurant } from '../../core/models/restaurant.model'
import { routes } from '../../app.routes'

const RESTAURANT: Restaurant = {
  id: 'rest-1', name: 'El Gourmet', address: 'Calle Mayor 10', email: 'a@b.c', phone: '600',
  ownerFirstName: 'A', ownerLastName: 'B', logoUrl: null, createdAt: '', updatedAt: ''
}

describe('RestaurantListComponent', () => {
  it('cada tarjeta enlaza a la selección de mesa del restaurante', async () => {
    TestBed.configureTestingModule({
      imports: [RestaurantListComponent, LucideAngularModule.pick({ Utensils })],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: RestaurantService, useValue: { getAll: () => of([RESTAURANT]) } }
      ]
    })
    const fixture = TestBed.createComponent(RestaurantListComponent)
    fixture.detectChanges()
    await fixture.whenStable()
    const card = fixture.nativeElement.querySelector('a.restaurant-card') as HTMLAnchorElement
    expect(card.getAttribute('href')).toBe('/restaurants/rest-1/table')
  })
})

describe('rutas de la app', () => {
  it('restaurants/:id/table es lazy y está dentro del shell protegido por authGuard', () => {
    const shell = routes.find(r => r.path === '' && r.children)!
    expect(shell.canActivate).toContain(authGuard)
    const route = shell.children!.find(r => r.path === 'restaurants/:id/table')
    expect(route).toBeDefined()
    expect(typeof route!.loadComponent).toBe('function')
  })
})
