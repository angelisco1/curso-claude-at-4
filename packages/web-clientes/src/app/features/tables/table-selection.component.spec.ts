import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { HttpErrorResponse } from '@angular/common/http'
import { provideRouter, Router } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { Observable, of, Subject, throwError } from 'rxjs'
import { TableSelectionComponent } from './table-selection.component'
import { TableService } from '../../core/services/table.service'
import { RestaurantService } from '../../core/services/restaurant.service'
import { CartStore } from '../../core/store/cart.store'
import { PublicTable } from '../../core/models/table.model'
import { Restaurant } from '../../core/models/restaurant.model'

const RESTAURANT: Restaurant = {
  id: 'rest-1', name: 'Restaurante El Gourmet', address: 'Calle Mayor 10, Madrid', email: 'a@b.c', phone: '600',
  ownerFirstName: 'A', ownerLastName: 'B', logoUrl: null, createdAt: '', updatedAt: ''
}

const TABLES: PublicTable[] = [
  { id: 't1', number: 1, description: '', capacity: 2, status: 'libre' },
  { id: 't2', number: 2, description: '', capacity: 2, status: 'ocupada' },
  { id: 't3', number: 3, description: '', capacity: 4, status: 'libre' },
  { id: 't4', number: 4, description: '', capacity: 4, status: 'reservada' },
  { id: 't5', number: 5, description: '', capacity: 6, status: 'libre' },
  { id: 't13', number: 13, description: '', capacity: 1, status: 'libre' }
]

function httpError(error: string, status = 400): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status, error: { error, message: 'mensaje de la API' } }))
}

interface Mocks {
  getTables: ReturnType<typeof vi.fn>
  occupy: ReturnType<typeof vi.fn>
  validateReservation: ReturnType<typeof vi.fn>
  occupyReserved: ReturnType<typeof vi.fn>
  getById: ReturnType<typeof vi.fn>
}

async function setup(overrides: Partial<Mocks> = {}) {
  const mocks: Mocks = {
    getTables: vi.fn(() => of(TABLES)),
    occupy: vi.fn(() => of({ ...TABLES[4], status: 'ocupada' })),
    validateReservation: vi.fn(() => of({ id: 't4', number: 4, description: '', capacity: 4 })),
    occupyReserved: vi.fn(() => of({ ...TABLES[3], status: 'ocupada' })),
    getById: vi.fn(() => of(RESTAURANT)),
    ...overrides
  }
  sessionStorage.clear()
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([{ path: 'restaurants/:id/table', component: TableSelectionComponent }]),
      {
        provide: TableService,
        useValue: {
          getTables: mocks.getTables,
          occupy: mocks.occupy,
          validateReservation: mocks.validateReservation,
          occupyReserved: mocks.occupyReserved
        }
      },
      { provide: RestaurantService, useValue: { getById: mocks.getById } }
    ]
  })
  const harness = await RouterTestingHarness.create('/restaurants/rest-1/table')
  const router = TestBed.inject(Router)
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
  const cart = TestBed.inject(CartStore)
  const el = harness.routeNativeElement as HTMLElement
  const refresh = async () => {
    harness.detectChanges()
    await harness.fixture.whenStable()
  }
  await refresh()
  return { harness, el, mocks, navigate, cart, refresh }
}

type Ctx = Awaited<ReturnType<typeof setup>>

function buttonByText(el: HTMLElement, text: string): HTMLButtonElement | undefined {
  return (Array.from(el.querySelectorAll('button')) as HTMLButtonElement[]).find(b => b.textContent?.trim() === text)
}

function table(el: HTMLElement, n: number): HTMLButtonElement {
  return (Array.from(el.querySelectorAll('button.table')) as HTMLButtonElement[])
    .find(b => b.getAttribute('aria-label')?.startsWith(`Mesa ${n},`))!
}

function chip(el: HTMLElement, label: string): HTMLButtonElement {
  return (Array.from(el.querySelectorAll('.chips button')) as HTMLButtonElement[]).find(b => b.textContent?.trim() === label)!
}

async function click(ctx: Ctx, button: HTMLElement) {
  button.click()
  await ctx.refresh()
}

describe('TableSelectionComponent — elegir una mesa libre', () => {
  afterEach(() => vi.restoreAllMocks())

  it('muestra restaurante, dirección, volver, pasos, pestañas y el plano', async () => {
    const { el, mocks } = await setup()
    expect(mocks.getById).toHaveBeenCalledWith('rest-1')
    expect(mocks.getTables).toHaveBeenCalledWith('rest-1')
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Restaurante El Gourmet')
    expect(el.textContent).toContain('Calle Mayor 10, Madrid · Elige dónde vas a sentarte antes de pedir')
    const back = Array.from(el.querySelectorAll('a')).find(a => a.textContent?.includes('Volver a restaurantes'))
    expect(back?.getAttribute('href')).toBe('/restaurants')
    expect(el.querySelector('ol[aria-label="Pasos del pedido"]')).not.toBeNull()
    expect(buttonByText(el, 'Elegir una mesa libre')?.getAttribute('aria-pressed')).toBe('true')
    expect(buttonByText(el, 'Tengo una reserva')?.getAttribute('aria-pressed')).toBe('false')
    expect(el.querySelectorAll('button.table').length).toBe(TABLES.length)
  })

  it('los chips filtran por personas y actualizan el texto de mesas libres', async () => {
    const ctx = await setup()
    const { el } = ctx
    const labels = Array.from(el.querySelectorAll('.chips button')).map(b => b.textContent?.trim())
    expect(labels).toEqual(['Todas', '1', '2', '3', '4', '5', '6+'])
    expect(chip(el, 'Todas').getAttribute('aria-pressed')).toBe('true')
    expect(el.querySelector('.free-label')?.textContent?.trim()).toBe('4 mesas libres')

    await click(ctx, chip(el, '5'))
    expect(chip(el, '5').getAttribute('aria-pressed')).toBe('true')
    expect(chip(el, 'Todas').getAttribute('aria-pressed')).toBe('false')
    expect(el.querySelector('.free-label')?.textContent?.trim()).toBe('1 mesa libre para 5 personas')
    expect(table(el, 5).disabled).toBe(false)
    expect(table(el, 3).disabled).toBe(true)
    expect(table(el, 1).disabled).toBe(true)

    await click(ctx, chip(el, '6+'))
    expect(el.querySelector('.free-label')?.textContent?.trim()).toBe('1 mesa libre para 6 o más personas')

    await click(ctx, chip(el, '1'))
    expect(el.querySelector('.free-label')?.textContent?.trim()).toBe('4 mesas libres para 1 persona')
  })

  it('elegir una mesa la marca como "Tu mesa" y llena el panel', async () => {
    const ctx = await setup()
    const { el } = ctx
    expect(buttonByText(el, 'Continuar a la carta')?.disabled).toBe(true)
    expect(el.textContent).toContain('Toca una mesa libre del plano para elegirla.')
    await click(ctx, table(el, 3))
    expect(table(el, 3).getAttribute('aria-pressed')).toBe('true')
    expect(table(el, 3).querySelector('.status')?.textContent?.trim()).toBe('Tu mesa')
    expect(el.textContent).toContain('Mesa M3')
    expect(el.textContent).toContain('Elegida en sala')
    expect(buttonByText(el, 'Continuar a la carta')?.disabled).toBe(false)
  })

  it('cambiar el filtro deselecciona la mesa si ya no cumple', async () => {
    const ctx = await setup()
    const { el } = ctx
    await click(ctx, table(el, 3))
    await click(ctx, chip(el, '4'))
    expect(table(el, 3).getAttribute('aria-pressed')).toBe('true')
    await click(ctx, chip(el, '5'))
    expect(table(el, 3).getAttribute('aria-pressed')).toBe('false')
    expect(buttonByText(el, 'Continuar a la carta')?.disabled).toBe(true)
  })

  it('"Cambiar de mesa" limpia la selección', async () => {
    const ctx = await setup()
    const { el } = ctx
    await click(ctx, table(el, 3))
    await click(ctx, buttonByText(el, 'Cambiar de mesa')!)
    expect(table(el, 3).getAttribute('aria-pressed')).toBe('false')
  })

  it('"Continuar" ocupa con el número de personas, guarda la mesa y navega a la carta', async () => {
    const ctx = await setup()
    const { el, mocks, cart, navigate } = ctx
    await click(ctx, chip(el, '5'))
    await click(ctx, table(el, 5))
    await click(ctx, buttonByText(el, 'Continuar a la carta')!)
    expect(mocks.occupy).toHaveBeenCalledWith('rest-1', 't5', 5)
    expect(cart.tableId()).toBe('t5')
    expect(cart.tableNumber()).toBe(5)
    expect(cart.tableRestaurantId()).toBe('rest-1')
    expect(navigate).toHaveBeenCalledWith(['/restaurants', 'rest-1'])
  })

  it('con "Todas" no envía personas y con "6+" envía 6', async () => {
    const ctx = await setup()
    const { el, mocks } = ctx
    await click(ctx, table(el, 3))
    await click(ctx, buttonByText(el, 'Continuar a la carta')!)
    expect(mocks.occupy).toHaveBeenLastCalledWith('rest-1', 't3', undefined)

    await click(ctx, chip(el, '6+'))
    await click(ctx, table(el, 5))
    await click(ctx, buttonByText(el, 'Continuar a la carta')!)
    expect(mocks.occupy).toHaveBeenLastCalledWith('rest-1', 't5', 6)
  })

  it.each(['TableNotAvailableError', 'TableNotFoundError', 'InvalidPeopleCountError'])(
    'si occupy falla con %s muestra la alerta, deselecciona y recarga', async (code) => {
      const ctx = await setup({ occupy: vi.fn(() => httpError(code, code === 'TableNotFoundError' ? 404 : 400)) })
      const { el, mocks, navigate, cart } = ctx
      await click(ctx, table(el, 3))
      await click(ctx, buttonByText(el, 'Continuar a la carta')!)
      expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe('Esta mesa ya no está disponible. Elige otra.')
      expect(table(el, 3).getAttribute('aria-pressed')).toBe('false')
      expect(mocks.getTables).toHaveBeenCalledTimes(2)
      expect(navigate).not.toHaveBeenCalled()
      expect(cart.tableId()).toBeNull()
    })

  it('si occupy falla por otra causa muestra un error genérico', async () => {
    const ctx = await setup({ occupy: vi.fn(() => httpError('InternalServerError', 500)) })
    const { el } = ctx
    await click(ctx, table(el, 3))
    await click(ctx, buttonByText(el, 'Continuar a la carta')!)
    expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe('No se pudo completar la operación. Inténtalo de nuevo.')
  })

  it('muestra un estado de carga mientras llegan las mesas', async () => {
    const pending = new Subject<PublicTable[]>()
    const ctx = await setup({ getTables: vi.fn(() => pending.asObservable()) })
    expect(ctx.el.querySelector('[role="status"].loading')).not.toBeNull()
    pending.next(TABLES)
    pending.complete()
    await ctx.refresh()
    expect(ctx.el.querySelector('.loading')).toBeNull()
    expect(ctx.el.querySelectorAll('button.table').length).toBe(TABLES.length)
  })

  it('muestra un error si no se pueden cargar las mesas', async () => {
    const { el } = await setup({ getTables: vi.fn(() => httpError('InternalServerError', 500)) })
    expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe('No se pudieron cargar las mesas del restaurante.')
    expect(el.querySelectorAll('button.table').length).toBe(0)
  })
})

describe('TableSelectionComponent — tengo una reserva', () => {
  afterEach(() => vi.restoreAllMocks())

  async function toReserva(overrides: Partial<Mocks> = {}) {
    const ctx = await setup(overrides)
    await click(ctx, buttonByText(ctx.el, 'Tengo una reserva')!)
    return ctx
  }

  function codeInput(el: HTMLElement): HTMLInputElement {
    const label = Array.from(el.querySelectorAll('label')).find(l => l.textContent?.trim() === 'Código de reserva')!
    return el.querySelector(`#${label.htmlFor}`) as HTMLInputElement
  }

  async function type(ctx: Ctx, value: string) {
    const input = codeInput(ctx.el)
    input.value = value
    input.dispatchEvent(new Event('input'))
    await ctx.refresh()
  }

  async function validate(ctx: Ctx, code: string) {
    await type(ctx, code)
    await click(ctx, buttonByText(ctx.el, 'Validar código')!)
  }

  it('oculta el filtro, deja el plano sin elección y limpia la selección', async () => {
    const ctx = await setup()
    await click(ctx, table(ctx.el, 3))
    await click(ctx, buttonByText(ctx.el, 'Tengo una reserva')!)
    const { el } = ctx
    expect(buttonByText(el, 'Tengo una reserva')?.getAttribute('aria-pressed')).toBe('true')
    expect(buttonByText(el, 'Elegir una mesa libre')?.getAttribute('aria-pressed')).toBe('false')
    expect(el.querySelector('.chips')).toBeNull()
    expect((Array.from(el.querySelectorAll('button.table')) as HTMLButtonElement[]).every(b => b.disabled)).toBe(true)
    expect(table(el, 3).getAttribute('aria-pressed')).toBe('false')
    expect(el.textContent).toContain('Valida tu código y te asignaremos la mesa reservada.')
  })

  it('muestra la tarjeta del código con label, placeholder y botón', async () => {
    const { el } = await toReserva()
    expect(el.textContent).toContain('Introduce tu código de reserva')
    const input = codeInput(el)
    expect(input).not.toBeNull()
    expect(input.placeholder).toBe('Ej. RT-4821')
    expect(buttonByText(el, 'Validar código')).toBeDefined()
  })

  it('convierte el código a mayúsculas al teclear', async () => {
    const ctx = await toReserva()
    await type(ctx, 'rt-4821')
    expect(codeInput(ctx.el).value).toBe('RT-4821')
  })

  it('un código válido confirma la reserva, marca la mesa y llena el panel', async () => {
    const ctx = await toReserva()
    const { el, mocks } = ctx
    await validate(ctx, ' rt-4821 ')
    expect(mocks.validateReservation).toHaveBeenCalledWith('rest-1', 'RT-4821')
    const status = el.querySelector('[role="status"]')
    expect(status?.textContent).toContain('Reserva confirmada · Mesa M4')
    expect(status?.textContent).toContain('Hasta 4 personas')
    expect(status?.textContent).toContain('Te la marcamos en la lista ↓')
    expect(table(el, 4).getAttribute('aria-pressed')).toBe('true')
    expect(table(el, 4).querySelector('.status')?.textContent?.trim()).toBe('Tu mesa')
    expect(el.textContent).toContain('Mesa M4')
    expect(el.textContent).toContain('Reserva RT-4821')
    expect(buttonByText(el, 'Continuar a la carta')?.disabled).toBe(false)
    expect(el.querySelector('[role="alert"]')).toBeNull()
  })

  it('un código incorrecto muestra la alerta y marca el campo; se retira al teclear', async () => {
    const ctx = await toReserva({ validateReservation: vi.fn(() => httpError('InvalidReservationCodeError')) })
    const { el } = ctx
    await validate(ctx, 'RT-0000')
    expect(el.querySelector('[role="alert"]')?.textContent?.trim())
      .toBe('No encontramos ninguna reserva con ese código. Revísalo o elige una mesa libre.')
    expect(codeInput(el).getAttribute('aria-invalid')).toBe('true')
    expect(codeInput(el).classList).toContain('invalid')
    expect(buttonByText(el, 'Continuar a la carta')?.disabled).toBe(true)
    await type(ctx, 'RT-00001')
    expect(el.querySelector('[role="alert"]')).toBeNull()
    expect(codeInput(el).getAttribute('aria-invalid')).toBe('false')
  })

  it('un código vacío muestra la alerta sin llamar a la API', async () => {
    const ctx = await toReserva()
    await validate(ctx, '   ')
    expect(ctx.mocks.validateReservation).not.toHaveBeenCalled()
    expect(ctx.el.querySelector('[role="alert"]')?.textContent?.trim())
      .toBe('No encontramos ninguna reserva con ese código. Revísalo o elige una mesa libre.')
  })

  it('"Continuar" ocupa la mesa reservada, la guarda y navega a la carta', async () => {
    const ctx = await toReserva()
    await validate(ctx, 'RT-4821')
    await click(ctx, buttonByText(ctx.el, 'Continuar a la carta')!)
    expect(ctx.mocks.occupyReserved).toHaveBeenCalledWith('rest-1', 'RT-4821')
    expect(ctx.cart.tableId()).toBe('t4')
    expect(ctx.cart.tableNumber()).toBe(4)
    expect(ctx.navigate).toHaveBeenCalledWith(['/restaurants', 'rest-1'])
  })

  it('si occupyReserved falla muestra el error y no navega', async () => {
    const ctx = await toReserva({ occupyReserved: vi.fn(() => httpError('InvalidReservationCodeError')) })
    await validate(ctx, 'RT-4821')
    await click(ctx, buttonByText(ctx.el, 'Continuar a la carta')!)
    expect(ctx.el.querySelector('[role="alert"]')?.textContent?.trim())
      .toBe('No encontramos ninguna reserva con ese código. Revísalo o elige una mesa libre.')
    expect(ctx.el.querySelector('.reservation-ok')).toBeNull()
    expect(ctx.navigate).not.toHaveBeenCalled()
    expect(ctx.cart.tableId()).toBeNull()
  })

  it('volver a "Elegir una mesa libre" limpia la reserva validada', async () => {
    const ctx = await toReserva()
    await validate(ctx, 'RT-4821')
    await click(ctx, buttonByText(ctx.el, 'Elegir una mesa libre')!)
    expect(ctx.el.querySelector('.reservation-ok')).toBeNull()
    expect(table(ctx.el, 4).getAttribute('aria-pressed')).toBe('false')
    await click(ctx, buttonByText(ctx.el, 'Tengo una reserva')!)
    expect(codeInput(ctx.el).value).toBe('')
    expect(buttonByText(ctx.el, 'Continuar a la carta')?.disabled).toBe(true)
  })

  it('"Cambiar de mesa" limpia la reserva validada', async () => {
    const ctx = await toReserva()
    await validate(ctx, 'RT-4821')
    await click(ctx, buttonByText(ctx.el, 'Cambiar de mesa')!)
    expect(ctx.el.querySelector('.reservation-ok')).toBeNull()
    expect(table(ctx.el, 4).getAttribute('aria-pressed')).toBe('false')
    expect(codeInput(ctx.el).value).toBe('')
  })
})
