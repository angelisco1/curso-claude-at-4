import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideZonelessChangeDetection, signal } from '@angular/core'
import { LucideAngularModule, Plus, Edit, Trash2, Armchair } from 'lucide-angular'
import { TableListComponent } from './table-list.component'
import { TableStore } from '../../store/table.store'
import type { Table } from '../../models/table.model'

const mk = (over: Partial<Table> = {}): Table => ({
  id: 't1', restaurantId: 'r1', number: 1, description: 'Ventana', capacity: 4,
  status: 'libre', reservationCode: null, createdAt: '', updatedAt: '', ...over
})

function setup(tables: Table[], error: string | null = null) {
  const tablesSig = signal(tables)
  const errorSig = signal<string | null>(error)
  const store = {
    tables: tablesSig.asReadonly(),
    loading: signal(false).asReadonly(),
    error: errorSig.asReadonly(),
    load: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(true),
    updateStatus: vi.fn().mockResolvedValue(true),
    clearError: vi.fn(),
    setTables: (t: Table[]) => tablesSig.set(t)
  }
  TestBed.configureTestingModule({
    imports: [TableListComponent, LucideAngularModule.pick({ Plus, Edit, Trash2, Armchair })],
    providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: TableStore, useValue: store }]
  })
  const fixture = TestBed.createComponent(TableListComponent)
  fixture.componentInstance.restaurantId = 'r1'
  fixture.detectChanges()
  return { fixture, store, el: fixture.nativeElement as HTMLElement }
}

describe('TableListComponent', () => {
  it('pinta una fila por mesa con número, descripción, capacidad e insignia de estado', () => {
    const { el } = setup([mk(), mk({ id: 't2', number: 2, description: 'Terraza', capacity: 6, status: 'ocupada' })])
    const rows = el.querySelectorAll('tbody tr')
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toContain('Ventana')
    expect(rows[0].textContent).toContain('4')
    expect(rows[0].querySelector('.badge')?.textContent?.trim()).toBe('libre')
    expect(rows[1].querySelector('.badge')?.textContent?.trim()).toBe('ocupada')
  })

  it('muestra el código de reserva solo en mesas reservadas', () => {
    const { el } = setup([mk({ status: 'reservada', reservationCode: 'RT-4821' }), mk({ id: 't2', number: 2 })])
    const rows = el.querySelectorAll('tbody tr')
    expect(rows[0].textContent).toContain('RT-4821')
    expect(rows[1].textContent).not.toContain('RT-')
  })

  it('muestra estado vacío sin mesas', () => {
    const { el } = setup([])
    expect(el.textContent).toContain('No hay mesas')
    expect(el.querySelector('table')).toBeNull()
  })

  it('enlaces de nuevo y editar', () => {
    const { el } = setup([mk()])
    expect(el.querySelector('a[href$="/new"]')).not.toBeNull()
    expect(el.querySelector('a[aria-label="Editar mesa 1"]')?.getAttribute('href')).toContain('t1/edit')
  })

  it('borrar pide confirmación y llama a delete del store', async () => {
    const { el, store } = setup([mk()])
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    ;(el.querySelector('button[aria-label="Eliminar mesa 1"]') as HTMLButtonElement).click()
    await Promise.resolve()
    expect(store.delete).toHaveBeenCalledWith('r1', 't1')
  })

  it('no borra si se cancela la confirmación', () => {
    const { el, store } = setup([mk()])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    ;(el.querySelector('button[aria-label="Eliminar mesa 1"]') as HTMLButtonElement).click()
    expect(store.delete).not.toHaveBeenCalled()
  })

  it('el botón de borrar de una mesa ocupada está deshabilitado', () => {
    const { el } = setup([mk({ status: 'ocupada' })])
    expect((el.querySelector('button[aria-label="Eliminar mesa 1"]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('muestra el error del store con role="alert"', () => {
    const { el } = setup([mk()], 'No se pudo eliminar la mesa.')
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo eliminar la mesa.')
  })

  describe('cambio de estado', () => {
    it('cada fila tiene un selector con label accesible y las 3 opciones', () => {
      const { el } = setup([mk()])
      const select = el.querySelector('select[aria-label="Estado de la mesa 1"]') as HTMLSelectElement
      expect(select).not.toBeNull()
      expect(Array.from(select.options).map(o => o.value)).toEqual(['libre', 'ocupada', 'reservada'])
      expect(select.value).toBe('libre')
    })

    it('al cambiarlo llama a updateStatus del store', () => {
      const { el, store } = setup([mk()])
      const select = el.querySelector('select[aria-label="Estado de la mesa 1"]') as HTMLSelectElement
      select.value = 'reservada'
      select.dispatchEvent(new Event('change'))
      expect(store.updateStatus).toHaveBeenCalledWith('r1', 't1', 'reservada')
    })

    it('muestra el código devuelto por la API al pasar a reservada', () => {
      const { fixture, el } = setup([mk()])
      expect(el.textContent).not.toContain('RT-9999')
      const store = TestBed.inject(TableStore) as any
      store.setTables([mk({ status: 'reservada', reservationCode: 'RT-9999' })])
      fixture.detectChanges()
      expect(el.querySelector('tbody tr')?.textContent).toContain('RT-9999')
    })
  })
})
