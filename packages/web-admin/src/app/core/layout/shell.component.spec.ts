import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideZonelessChangeDetection, signal } from '@angular/core'
import { LucideAngularModule, Armchair, ChevronRight, LayoutDashboard, LogOut, Package, Plus, Settings, Users, Utensils } from 'lucide-angular'
import { AuthService, AuthStore } from '@resttek/web-shared'
import { ShellComponent } from './shell.component'
import { RestaurantStore } from '../../features/restaurants/store/restaurant.store'

describe('ShellComponent', () => {
  it('el sub-nav del restaurante contiene un enlace "Mesas" a /restaurants/:id/tables', async () => {
    TestBed.configureTestingModule({
      imports: [ShellComponent, LucideAngularModule.pick({ Armchair, ChevronRight, LayoutDashboard, LogOut, Package, Plus, Settings, Users, Utensils })],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthStore, useValue: { userRole: () => 'admin', user: () => ({ name: 'Admin' }) } },
        { provide: RestaurantStore, useValue: { loadAll: vi.fn(), restaurants: signal([{ id: 'r1', name: 'Rest' }]), loading: signal(false) } }
      ]
    })
    const fixture = TestBed.createComponent(ShellComponent)
    fixture.componentInstance.expandedRestaurantId.set('r1')
    fixture.detectChanges()
    await fixture.whenStable()
    const link = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.sub-nav a'))
      .find(a => a.textContent?.trim() === 'Mesas')
    expect(link).toBeDefined()
    expect(link!.getAttribute('href')).toBe('/restaurants/r1/tables')
  })
})
