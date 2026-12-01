import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { BookingStepsComponent } from './booking-steps.component'

async function render(current: number) {
  TestBed.configureTestingModule({ imports: [BookingStepsComponent], providers: [provideZonelessChangeDetection()] })
  const fixture = TestBed.createComponent(BookingStepsComponent)
  fixture.componentRef.setInput('current', current)
  fixture.detectChanges()
  await fixture.whenStable()
  return fixture.nativeElement as HTMLElement
}

describe('BookingStepsComponent', () => {
  it('es una lista "Pasos del pedido" con Restaurante, Mesa y Carta', async () => {
    const el = await render(2)
    const list = el.querySelector('ol')
    expect(list?.getAttribute('aria-label')).toBe('Pasos del pedido')
    const steps = Array.from(el.querySelectorAll('li.step .step-name')).map(s => s.textContent?.trim())
    expect(steps).toEqual(['Restaurante', 'Mesa', 'Carta'])
    const markers = Array.from(el.querySelectorAll('li.step .marker')).map(s => s.textContent?.trim())
    expect(markers).toEqual(['', '2', '3'])
  })

  it('marca el paso actual con aria-current="step" y el anterior como completado', async () => {
    const el = await render(2)
    const steps = Array.from(el.querySelectorAll('li.step'))
    expect(steps[1].getAttribute('aria-current')).toBe('step')
    expect(steps[0].hasAttribute('aria-current')).toBe(false)
    expect(steps[2].hasAttribute('aria-current')).toBe(false)
    expect(steps[0].classList).toContain('done')
    expect(steps[0].querySelector('.sr-only')?.textContent).toContain('completado')
    expect(steps[2].classList).not.toContain('done')
  })

  it('los separadores están ocultos a tecnologías de asistencia', async () => {
    const el = await render(2)
    const separators = Array.from(el.querySelectorAll('li.separator'))
    expect(separators.length).toBe(2)
    expect(separators.every(s => s.getAttribute('aria-hidden') === 'true')).toBe(true)
  })
})
