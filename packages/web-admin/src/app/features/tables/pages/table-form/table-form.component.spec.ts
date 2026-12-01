import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, Router, provideRouter } from '@angular/router'
import { provideZonelessChangeDetection } from '@angular/core'
import { of } from 'rxjs'
import { LucideAngularModule, ChevronLeft } from 'lucide-angular'
import { TableFormComponent } from './table-form.component'
import { TableStore } from '../../store/table.store'
import { TableService } from '../../services/table.service'
import { signal } from '@angular/core'

function setup(id: string | null = null) {
  const errorSig = signal<string | null>(null)
  const store = {
    error: errorSig.asReadonly(),
    create: vi.fn().mockResolvedValue(true),
    update: vi.fn().mockResolvedValue(true),
    clearError: vi.fn(),
    setError: (m: string | null) => errorSig.set(m)
  }
  const service = {
    getAll: vi.fn().mockReturnValue(of([
      { id: 't9', number: 7, description: 'Barra', capacity: 3, status: 'libre', reservationCode: null }
    ]))
  }
  TestBed.configureTestingModule({
    imports: [TableFormComponent, LucideAngularModule.pick({ ChevronLeft })],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      { provide: TableStore, useValue: store },
      { provide: TableService, useValue: service },
      {
        provide: ActivatedRoute,
        useValue: {
          parent: { snapshot: { params: { restaurantId: 'r1' } } },
          snapshot: { paramMap: { get: () => id } }
        }
      }
    ]
  })
  const router = TestBed.inject(Router)
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
  const fixture = TestBed.createComponent(TableFormComponent)
  return { fixture, store, navigate, el: fixture.nativeElement as HTMLElement }
}

async function render(fixture: ReturnType<typeof setup>['fixture']) {
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
}

function fill(el: HTMLElement, label: string, value: string) {
  const input = el.querySelector(`input[aria-label="${label}"], #${label}`) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input'))
}

const submit = async (fixture: ReturnType<typeof setup>['fixture']) => {
  ;(fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'))
  await fixture.whenStable()
  fixture.detectChanges()
}

describe('TableFormComponent', () => {
  it('tiene campos con label asociado para número, descripción y capacidad', async () => {
    const { fixture, el } = setup()
    await render(fixture)
    for (const [label, id] of [['Número', 'table-number'], ['Descripción', 'table-description'], ['Capacidad', 'table-capacity']]) {
      const lab = Array.from(el.querySelectorAll('label')).find(l => l.textContent?.includes(label))
      expect(lab?.getAttribute('for')).toBe(id)
      expect(el.querySelector('#' + id)).not.toBeNull()
    }
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Nueva mesa')
  })

  it('no envía si número o capacidad no son válidos y muestra mensajes en español', async () => {
    const { fixture, store, el } = setup()
    await render(fixture)
    await submit(fixture)
    expect(store.create).not.toHaveBeenCalled()
    expect(el.querySelector('#table-number-error')?.textContent).toContain('número')
    expect(el.querySelector('#table-capacity-error')?.textContent).toContain('capacidad')
    fill(el, 'table-number', '0')
    fill(el, 'table-capacity', '2.5')
    await submit(fixture)
    expect(store.create).not.toHaveBeenCalled()
    expect(el.querySelector('#table-number-error')).not.toBeNull()
    expect(el.querySelector('#table-capacity-error')).not.toBeNull()
  })

  it('en alta llama a create con enteros y navega al listado', async () => {
    const { fixture, store, navigate, el } = setup()
    await render(fixture)
    fill(el, 'table-number', '5')
    fill(el, 'table-description', 'Terraza')
    fill(el, 'table-capacity', '4')
    await submit(fixture)
    expect(store.create).toHaveBeenCalledWith('r1', { number: 5, description: 'Terraza', capacity: 4 })
    expect(navigate).toHaveBeenCalledWith(['/restaurants', 'r1', 'tables'])
  })

  it('en edición precarga la mesa por :id y llama a update', async () => {
    const { fixture, store, navigate, el } = setup('t9')
    await render(fixture)
    expect((el.querySelector('#table-number') as HTMLInputElement).value).toBe('7')
    expect((el.querySelector('#table-description') as HTMLInputElement).value).toBe('Barra')
    expect((el.querySelector('#table-capacity') as HTMLInputElement).value).toBe('3')
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Editar mesa')
    fill(el, 'table-capacity', '6')
    await submit(fixture)
    expect(store.update).toHaveBeenCalledWith('r1', 't9', { number: 7, description: 'Barra', capacity: 6 })
    expect(navigate).toHaveBeenCalledWith(['/restaurants', 'r1', 'tables'])
  })

  it('muestra el error de la API y no navega', async () => {
    const { fixture, store, navigate, el } = setup()
    store.create.mockResolvedValue(false)
    await render(fixture)
    fill(el, 'table-number', '5')
    fill(el, 'table-capacity', '4')
    store.setError('Ya existe una mesa con ese número')
    await submit(fixture)
    expect(navigate).not.toHaveBeenCalled()
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ya existe una mesa con ese número')
  })
})
