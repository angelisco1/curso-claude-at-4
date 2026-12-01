import { TestBed, ComponentFixture } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TableMapComponent } from './table-map.component'
import { PublicTable } from '../../core/models/table.model'

const TABLES: PublicTable[] = [
  { id: 't1', number: 1, description: '', capacity: 2, status: 'libre' },
  { id: 't2', number: 2, description: '', capacity: 2, status: 'ocupada' },
  { id: 't3', number: 3, description: '', capacity: 4, status: 'libre' },
  { id: 't4', number: 4, description: '', capacity: 4, status: 'reservada' },
  { id: 't5', number: 5, description: '', capacity: 6, status: 'libre' },
  { id: 't13', number: 13, description: '', capacity: 1, status: 'libre' }
]

interface Inputs {
  tables?: PublicTable[]
  selectedId?: string | null
  people?: number
  selectable?: boolean
}

async function render(inputs: Inputs = {}): Promise<ComponentFixture<TableMapComponent>> {
  TestBed.configureTestingModule({ imports: [TableMapComponent], providers: [provideZonelessChangeDetection()] })
  const fixture = TestBed.createComponent(TableMapComponent)
  fixture.componentRef.setInput('tables', inputs.tables ?? TABLES)
  fixture.componentRef.setInput('selectedId', inputs.selectedId ?? null)
  fixture.componentRef.setInput('people', inputs.people ?? 0)
  fixture.componentRef.setInput('selectable', inputs.selectable ?? true)
  fixture.detectChanges()
  await fixture.whenStable()
  return fixture
}

function buttons(fixture: ComponentFixture<TableMapComponent>): HTMLButtonElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll('button.table'))
}

function byNumber(fixture: ComponentFixture<TableMapComponent>, n: number): HTMLButtonElement {
  return buttons(fixture).find(b => b.getAttribute('aria-label')?.startsWith(`Mesa ${n},`))!
}

describe('TableMapComponent', () => {
  it('pinta un botón por mesa con M<número> y la capacidad', async () => {
    const fixture = await render()
    expect(buttons(fixture).length).toBe(TABLES.length)
    const b = byNumber(fixture, 3)
    expect(b.textContent).toContain('M3')
    expect(b.querySelector('.cap')?.textContent?.trim()).toBe('4')
  })

  it('usa aria-label "Mesa N, X personas, Estado" (singular con 1)', async () => {
    const fixture = await render()
    const labels = buttons(fixture).map(b => b.getAttribute('aria-label'))
    expect(labels).toContain('Mesa 3, 4 personas, Libre')
    expect(labels).toContain('Mesa 2, 2 personas, Ocupada')
    expect(labels).toContain('Mesa 4, 4 personas, Reservada')
    expect(labels).toContain('Mesa 13, 1 persona, Libre')
  })

  it('la etiqueta de estado es Libre, Reservada, Ocupada o "Tu mesa" para la seleccionada', async () => {
    const fixture = await render({ selectedId: 't3' })
    const label = (n: number) => byNumber(fixture, n).querySelector('.status')?.textContent?.trim()
    expect(label(1)).toBe('Libre')
    expect(label(2)).toBe('Ocupada')
    expect(label(4)).toBe('Reservada')
    expect(label(3)).toBe('Tu mesa')
    expect(byNumber(fixture, 3).getAttribute('aria-pressed')).toBe('true')
    expect(byNumber(fixture, 3).getAttribute('aria-label')).toBe('Mesa 3, 4 personas, Tu mesa')
    expect(byNumber(fixture, 1).getAttribute('aria-pressed')).toBe('false')
  })

  it('solo las libres que cumplen el filtro están habilitadas y emiten al pulsar', async () => {
    const fixture = await render({ people: 4 })
    const picked: PublicTable[] = []
    fixture.componentInstance.pick.subscribe(t => picked.push(t))
    expect(byNumber(fixture, 3).disabled).toBe(false)
    expect(byNumber(fixture, 5).disabled).toBe(false)
    expect(byNumber(fixture, 1).disabled).toBe(true)
    expect(byNumber(fixture, 2).disabled).toBe(true)
    expect(byNumber(fixture, 4).disabled).toBe(true)
    byNumber(fixture, 3).click()
    byNumber(fixture, 1).click()
    expect(picked.map(t => t.id)).toEqual(['t3'])
  })

  it('atenúa las mesas que no cumplen el filtro', async () => {
    const fixture = await render({ people: 4 })
    expect(byNumber(fixture, 1).classList).toContain('dim')
    expect(byNumber(fixture, 13).classList).toContain('dim')
    expect(byNumber(fixture, 3).classList).not.toContain('dim')
    expect(byNumber(fixture, 5).classList).not.toContain('dim')
  })

  it('sillas: la mitad redondeada hacia arriba arriba y hacia abajo abajo', async () => {
    const fixture = await render()
    const seats = (n: number, row: string) => byNumber(fixture, n).querySelectorAll(`.seats-${row} .seat`).length
    expect([seats(13, 'top'), seats(13, 'bottom')]).toEqual([1, 0])
    expect([seats(3, 'top'), seats(3, 'bottom')]).toEqual([2, 2])
    expect([seats(5, 'top'), seats(5, 'bottom')]).toEqual([3, 3])
  })

  it('en modo sin elección ninguna mesa emite', async () => {
    const fixture = await render({ selectable: false })
    const picked: PublicTable[] = []
    fixture.componentInstance.pick.subscribe(t => picked.push(t))
    buttons(fixture).forEach(b => b.click())
    expect(picked).toEqual([])
    expect(buttons(fixture).every(b => b.disabled)).toBe(true)
  })

  it('muestra la leyenda y el resumen "N mesas · M libres"', async () => {
    const fixture = await render()
    const legend = fixture.nativeElement.querySelector('.legend')?.textContent ?? ''
    for (const text of ['Libre', 'Reservada', 'Ocupada', 'Tu mesa']) {
      expect(legend).toContain(text)
    }
    expect(fixture.nativeElement.querySelector('.summary')?.textContent?.trim()).toBe('6 mesas · 4 libres')
  })
})
