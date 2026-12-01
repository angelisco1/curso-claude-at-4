import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, provideRouter } from '@angular/router'
import { provideZonelessChangeDetection } from '@angular/core'
import { LucideAngularModule, Armchair, ChevronRight, LayoutDashboard, LogOut, Package, Plus, Settings, Users, Utensils } from 'lucide-angular'
import { RestaurantDashboardComponent } from './restaurant-dashboard.component'
import { RestaurantStore } from '../../store/restaurant.store'

describe('RestaurantDashboardComponent', () => {
  it('contiene una tarjeta "Mesas"', async () => {
    TestBed.configureTestingModule({
      imports: [RestaurantDashboardComponent, LucideAngularModule.pick({ Armchair, ChevronRight, LayoutDashboard, LogOut, Package, Plus, Settings, Users, Utensils })],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: RestaurantStore, useValue: { getById: () => ({ name: 'Rest' }) } },
        { provide: ActivatedRoute, useValue: { parent: { snapshot: { params: { restaurantId: 'r1' } } } } }
      ]
    })
    const fixture = TestBed.createComponent(RestaurantDashboardComponent)
    fixture.detectChanges()
    const card = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a.dash-card'))
      .find(a => a.querySelector('h3')?.textContent?.trim() === 'Mesas')
    expect(card).toBeDefined()
  })
})
