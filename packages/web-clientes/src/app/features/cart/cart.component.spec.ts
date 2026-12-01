import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { HttpErrorResponse } from '@angular/common/http'
import { provideRouter, Router } from '@angular/router'
import { of, throwError } from 'rxjs'
import { CartComponent } from './cart.component'
import { CartStore, Dish } from '../../core/store/cart.store'
import { OrderService } from '../../core/services/order.service'

const DISH: Dish = {
  id: 'd1', name: 'Paella', description: null, price: 12, category: 'Principal', available: true, restaurantId: 'rest-1', ingredients: []
}

async function setup(createOrder = vi.fn(() => of({ id: 'o1' }))) {
  sessionStorage.clear()
  TestBed.configureTestingModule({
    imports: [CartComponent],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      { provide: OrderService, useValue: { createOrder } }
    ]
  })
  const cart = TestBed.inject(CartStore)
  cart.selectTable('rest-1', 't5', 5)
  cart.addItem(DISH, 2)
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
  const fixture = TestBed.createComponent(CartComponent)
  fixture.detectChanges()
  await fixture.whenStable()
  const el = fixture.nativeElement as HTMLElement
  const confirm = async () => {
    const button = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Confirmar pedido'))!
    button.click()
    fixture.detectChanges()
    await fixture.whenStable()
  }
  return { el, cart, navigate, createOrder, confirm }
}

describe('CartComponent', () => {
  afterEach(() => vi.restoreAllMocks())

  it('muestra la mesa elegida', async () => {
    const { el } = await setup()
    expect(el.textContent).toContain('Mesa M5')
  })

  it('envía el pedido con el tableId del CartStore y conserva la mesa', async () => {
    const { createOrder, confirm, cart, navigate } = await setup()
    await confirm()
    expect(createOrder).toHaveBeenCalledWith('rest-1', 't5', [{ dishId: 'd1', quantity: 2, notes: null }])
    expect(navigate).toHaveBeenCalledWith(['/orders', 'o1'])
    expect(cart.items()).toEqual([])
    expect(cart.tableId()).toBe('t5')
  })

  it('si la API rechaza la mesa, avisa, borra la mesa y ofrece volver a elegirla', async () => {
    const createOrder = vi.fn(() => throwError(() => new HttpErrorResponse({
      status: 400, error: { error: 'InvalidOrderTableError', message: 'Mesa no válida' }
    })))
    const { el, confirm, cart, navigate } = await setup(createOrder)
    await confirm()
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Tu mesa ya no es válida. Vuelve a elegir mesa.')
    const link = Array.from(el.querySelectorAll('a')).find(a => a.textContent?.trim() === 'Elegir mesa')
    expect(link?.getAttribute('href')).toBe('/restaurants/rest-1/table')
    expect(cart.tableId()).toBeNull()
    expect(cart.items().length).toBe(1)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('con otro error muestra el mensaje genérico y conserva la mesa', async () => {
    const createOrder = vi.fn(() => throwError(() => new HttpErrorResponse({ status: 500, error: { error: 'Internal Server Error' } })))
    const { el, confirm, cart } = await setup(createOrder)
    await confirm()
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Error al confirmar el pedido. Inténtalo de nuevo.')
    expect(cart.tableId()).toBe('t5')
  })
})
