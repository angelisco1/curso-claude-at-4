import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { LucideAngularModule, ChevronLeft, Plus, Trash2 } from 'lucide-angular'
import { DishFormComponent } from './dish-form.component'

async function createComponent() {
  TestBed.configureTestingModule({
    imports: [DishFormComponent, LucideAngularModule.pick({ ChevronLeft, Plus, Trash2 })],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting()
    ]
  })
  const fixture = TestBed.createComponent(DishFormComponent)
  fixture.detectChanges()
  await fixture.whenStable()
  return fixture
}

describe('DishFormComponent', () => {
  it('se instancia y muestra el título "Nuevo plato"', async () => {
    const fixture = await createComponent()
    expect(fixture.componentInstance).toBeTruthy()
    expect(fixture.nativeElement.textContent).toContain('Nuevo plato')
  })

  describe('estructura semántica', () => {
    it('contiene un form con novalidate y un h1 con el título', async () => {
      const el: HTMLElement = (await createComponent()).nativeElement
      const form = el.querySelector('form')
      expect(form).not.toBeNull()
      expect(form!.hasAttribute('novalidate')).toBe(true)
      expect(el.querySelector('h1')?.textContent?.trim()).toBe('Nuevo plato')
      expect(el.querySelector('.fake-title, .fake-label, .fake-subtitle')).toBeNull()
    })

    it.each([
      ['Nombre del plato (obligatorio)', 'INPUT'],
      ['Precio (€) (obligatorio)', 'INPUT'],
      ['Categoría', 'SELECT'],
      ['Disponible', 'SELECT'],
      ['Descripción (opcional)', 'TEXTAREA']
    ])('el campo "%s" se localiza por su etiqueta', async (text, tag) => {
      const el: HTMLElement = (await createComponent()).nativeElement
      const label = Array.from(el.querySelectorAll('label')).find(l => l.textContent?.trim() === text)
      expect(label, `label ${text}`).toBeDefined()
      const control = el.querySelector(`#${label!.htmlFor}`)
      expect(control?.tagName).toBe(tag)
    })
  })

  describe('controles operables con teclado', () => {
    async function withIngredient() {
      const fixture = await createComponent()
      fixture.componentInstance.form.ingredients = [{ ingredientId: 'i1', quantity: 2 }]
      fixture.detectChanges()
      return fixture
    }

    it('Guardar es button submit, Cancelar es un enlace, añadir y quitar son button', async () => {
      const el: HTMLElement = (await withIngredient()).nativeElement
      const buttons = Array.from(el.querySelectorAll('button'))
      const guardar = buttons.find(b => b.textContent?.includes('Guardar'))
      expect(guardar?.type).toBe('submit')
      const cancelar = Array.from(el.querySelectorAll('a')).find(a => a.textContent?.includes('Cancelar'))
      expect(cancelar?.hasAttribute('href')).toBe(true)
      const add = el.querySelector<HTMLButtonElement>('.add-ingredient-row button')
      expect(add?.type).toBe('button')
      const remove = el.querySelector<HTMLButtonElement>('.ingredient-chip button')
      expect(remove?.type).toBe('button')
      expect(el.querySelector('div[class*="btn"], div.chip-remove')).toBeNull()
    })

    it('el submit del form (Enter en un campo) llama a onSubmit', async () => {
      const fixture = await withIngredient()
      const spy = vi.spyOn(fixture.componentInstance, 'onSubmit').mockResolvedValue()
      const form: HTMLFormElement = fixture.nativeElement.querySelector('form')
      form.dispatchEvent(new Event('submit', { cancelable: true }))
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })
})
