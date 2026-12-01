import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { ActivatedRouteSnapshot, convertToParamMap, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router'
import { tableSelectedGuard } from './table-selected.guard'
import { CartStore } from '../store/cart.store'
import { routes } from '../../app.routes'

function run(restaurantId: string) {
  const route = { paramMap: convertToParamMap({ id: restaurantId }) } as ActivatedRouteSnapshot
  return TestBed.runInInjectionContext(() => tableSelectedGuard(route, {} as RouterStateSnapshot))
}

describe('tableSelectedGuard', () => {
  beforeEach(() => {
    sessionStorage.clear()
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([])] })
  })

  it('permite la carta si hay mesa elegida para ese restaurante', () => {
    TestBed.inject(CartStore).selectTable('rest-1', 't5', 5)
    expect(run('rest-1')).toBe(true)
  })

  it('redirige a la selección de mesa si no hay mesa', () => {
    const result = run('rest-1')
    expect(result).toBeInstanceOf(UrlTree)
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/restaurants/rest-1/table')
  })

  it('redirige si la mesa elegida es de otro restaurante', () => {
    TestBed.inject(CartStore).selectTable('rest-2', 't9', 9)
    const result = run('rest-1')
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/restaurants/rest-1/table')
  })
})

describe('rutas protegidas por mesa', () => {
  const shell = routes.find(r => r.path === '' && r.children)!

  it('la carta usa tableSelectedGuard', () => {
    const menu = shell.children!.find(r => r.path === 'restaurants/:id')!
    expect(menu.canActivate).toContain(tableSelectedGuard)
  })

  it('el carrito y la selección de mesa siguen accesibles', () => {
    for (const path of ['cart', 'restaurants/:id/table']) {
      const route = shell.children!.find(r => r.path === path)!
      expect(route.canActivate ?? []).not.toContain(tableSelectedGuard)
    }
  })
})
