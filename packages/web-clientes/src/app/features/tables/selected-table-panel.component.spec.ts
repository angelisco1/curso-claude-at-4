import { TestBed, ComponentFixture } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { SelectedTablePanelComponent, SelectedTableInfo } from './selected-table-panel.component'

async function render(table: SelectedTableInfo | null, emptyHint = 'Toca una mesa libre del plano para elegirla.', busy = false) {
  TestBed.configureTestingModule({ imports: [SelectedTablePanelComponent], providers: [provideZonelessChangeDetection()] })
  const fixture = TestBed.createComponent(SelectedTablePanelComponent)
  fixture.componentRef.setInput('table', table)
  fixture.componentRef.setInput('emptyHint', emptyHint)
  fixture.componentRef.setInput('busy', busy)
  fixture.detectChanges()
  await fixture.whenStable()
  return fixture
}

function button(fixture: ComponentFixture<SelectedTablePanelComponent>, text: string): HTMLButtonElement | undefined {
  const all = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
  return all.find(b => b.textContent?.trim() === text)
}

describe('SelectedTablePanelComponent', () => {
  it('sin mesa muestra el título, el texto de ayuda y "Continuar a la carta" deshabilitado', async () => {
    const fixture = await render(null, 'Valida tu código y te asignaremos la mesa reservada.')
    const el: HTMLElement = fixture.nativeElement
    expect(el.querySelector('h2')?.textContent?.trim()).toBe('Tu mesa')
    expect(el.textContent).toContain('Valida tu código y te asignaremos la mesa reservada.')
    expect(button(fixture, 'Continuar a la carta')?.disabled).toBe(true)
    expect(button(fixture, 'Cambiar de mesa')).toBeUndefined()
  })

  it('con mesa muestra número, capacidad, origen y botones habilitados', async () => {
    const fixture = await render({ number: 5, capacity: 6, origin: 'Elegida en sala' })
    const el: HTMLElement = fixture.nativeElement
    expect(el.textContent).toContain('Mesa M5')
    expect(el.textContent).toContain('Hasta 6 personas')
    const dts = Array.from(el.querySelectorAll('dt')).map(d => d.textContent?.trim())
    expect(dts).toEqual(['Capacidad', 'Origen'])
    const dds = Array.from(el.querySelectorAll('dd')).map(d => d.textContent?.trim())
    expect(dds).toEqual(['Hasta 6 personas', 'Elegida en sala'])
    expect(button(fixture, 'Continuar a la carta')?.disabled).toBe(false)
  })

  it('usa singular con capacidad 1', async () => {
    const fixture = await render({ number: 13, capacity: 1, origin: 'Reserva RT-4821' })
    expect(fixture.nativeElement.textContent).toContain('Hasta 1 persona')
    expect(fixture.nativeElement.textContent).not.toContain('Hasta 1 personas')
    expect(fixture.nativeElement.textContent).toContain('Reserva RT-4821')
  })

  it('"Continuar a la carta" emite continue y "Cambiar de mesa" emite clear', async () => {
    const fixture = await render({ number: 5, capacity: 6, origin: 'Elegida en sala' })
    let continued = 0
    let cleared = 0
    fixture.componentInstance.continue.subscribe(() => continued++)
    fixture.componentInstance.clear.subscribe(() => cleared++)
    button(fixture, 'Continuar a la carta')!.click()
    button(fixture, 'Cambiar de mesa')!.click()
    expect(continued).toBe(1)
    expect(cleared).toBe(1)
  })

  it('mientras se confirma (busy) deshabilita "Continuar a la carta"', async () => {
    const fixture = await render({ number: 5, capacity: 6, origin: 'Elegida en sala' }, '', true)
    const all = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    expect(all[0].disabled).toBe(true)
  })
})
