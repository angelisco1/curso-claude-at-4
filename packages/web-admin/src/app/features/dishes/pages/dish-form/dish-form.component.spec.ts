import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { LucideAngularModule, ChevronLeft, Plus, Trash2 } from 'lucide-angular'
import { DishFormComponent } from './dish-form.component'
import { DishStore } from '../../store/dish.store'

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

const INGREDIENTS = [
  { id: 'i1', name: 'Tomate', unit: 'kg' },
  { id: 'i2', name: 'Queso', unit: 'g' }
]

async function loadIngredients(fixture: Awaited<ReturnType<typeof createComponent>>) {
  const http = TestBed.inject(HttpTestingController)
  const done = fixture.componentInstance.ingredientStore.loadByRestaurant('r1')
  http.expectOne(r => r.url.endsWith('/restaurants/r1/ingredients')).flush(INGREDIENTS)
  await done
  fixture.detectChanges()
  await fixture.whenStable()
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

  describe('nombres accesibles', () => {
    it('enlace volver, añadir y quitar tienen nombre y los iconos están ocultos', async () => {
      const fixture = await createComponent()
      fixture.componentInstance.form.ingredients = [{ ingredientId: 'i1', quantity: 2 }]
      await loadIngredients(fixture)
      const el: HTMLElement = fixture.nativeElement
      expect(el.querySelector('a.back-link')?.getAttribute('aria-label')).toBe('Volver a la lista de platos')
      expect(el.querySelector('.add-ingredient-row button')?.getAttribute('aria-label')).toBe('Añadir ingrediente')
      expect(el.querySelector('.ingredient-chip button')?.getAttribute('aria-label')).toBe('Quitar Tomate (kg)')
      const icons = Array.from(el.querySelectorAll('lucide-icon'))
      expect(icons.length).toBeGreaterThan(0)
      icons.forEach(i => expect(i.getAttribute('aria-hidden')).toBe('true'))
    })
  })

  describe('sección de ingredientes', () => {
    async function ready() {
      const fixture = await createComponent()
      fixture.componentInstance.form.ingredients = [{ ingredientId: 'i1', quantity: 2 }]
      await loadIngredients(fixture)
      return fixture.nativeElement as HTMLElement
    }

    it('es un fieldset con legend y la lista es ul/li', async () => {
      const el = await ready()
      const fieldset = el.querySelector('fieldset')
      expect(fieldset?.querySelector('legend')?.textContent?.trim()).toBe('Ingredientes del plato')
      expect(fieldset?.querySelectorAll('ul > li').length).toBe(1)
    })

    it('select y cantidad tienen etiquetas propias', async () => {
      const el = await ready()
      const labelFor = (text: string) => {
        const l = Array.from(el.querySelectorAll('label')).find(x => x.textContent?.trim() === text)
        return el.querySelector(`#${l!.htmlFor}`)?.tagName
      }
      expect(labelFor('Ingrediente')).toBe('SELECT')
      expect(labelFor('Cantidad')).toBe('INPUT')
    })

    it('el orden de foco en el DOM es el lógico y sin tabindex positivos', async () => {
      const el = await ready()
      const focusables = Array.from(el.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea'))
      const names = focusables.map(f => f.id || f.getAttribute('aria-label') || f.textContent?.trim())
      expect(names).toEqual([
        'Volver a la lista de platos', 'dish-name', 'dish-price', 'dish-category', 'dish-available',
        'dish-description', 'Quitar Tomate (kg)', 'dish-ingredient', 'dish-ingredient-qty',
        'Añadir ingrediente', 'Cancelar', 'Guardar'
      ])
      el.querySelectorAll('[tabindex]').forEach(t => expect(Number(t.getAttribute('tabindex'))).toBeLessThanOrEqual(0))
    })
  })

  describe('validación en cliente', () => {
    async function setup() {
      const fixture = await createComponent()
      const store = TestBed.inject(DishStore)
      const create = vi.spyOn(store, 'create').mockResolvedValue()
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
      const el = fixture.nativeElement as HTMLElement
      const submit = async () => {
        el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
        await fixture.whenStable()
        fixture.detectChanges()
      }
      return { fixture, create, el, submit }
    }

    it('con nombre vacío y precio 0 no llama al store y muestra errores asociados', async () => {
      const { create, el, submit } = await setup()
      await submit()
      expect(create).not.toHaveBeenCalled()
      const name = el.querySelector('#dish-name')!
      const price = el.querySelector('#dish-price')!
      expect(el.querySelector('#dish-name-error')?.textContent).toContain('El nombre es obligatorio')
      expect(el.querySelector('#dish-price-error')?.textContent).toContain('El precio debe ser mayor que 0')
      expect(name.getAttribute('aria-invalid')).toBe('true')
      expect(name.getAttribute('aria-describedby')).toBe('dish-name-error')
      expect(price.getAttribute('aria-invalid')).toBe('true')
      expect(price.getAttribute('aria-describedby')).toBe('dish-price-error')
    })

    it('limpia el error de un campo al corregirlo', async () => {
      const { fixture, el, submit } = await setup()
      await submit()
      const name = el.querySelector<HTMLInputElement>('#dish-name')!
      name.value = 'Paella'
      name.dispatchEvent(new Event('input'))
      await fixture.whenStable()
      fixture.detectChanges()
      expect(el.querySelector('#dish-name-error')).toBeNull()
      expect(name.hasAttribute('aria-invalid')).toBe(false)
      expect(el.querySelector('#dish-price-error')).not.toBeNull()
    })

    it('con datos válidos no hay errores y se llama al store', async () => {
      const { fixture, create, el, submit } = await setup()
      fixture.componentInstance.form.name = 'Paella'
      fixture.componentInstance.form.price = 12
      await submit()
      expect(create).toHaveBeenCalledTimes(1)
      expect(el.querySelector('.field-error')).toBeNull()
    })
  })

  describe('resumen de errores', () => {
    async function invalid() {
      const fixture = await createComponent()
      vi.spyOn(TestBed.inject(DishStore), 'create').mockResolvedValue()
      const el = fixture.nativeElement as HTMLElement
      el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
      await fixture.whenStable()
      fixture.detectChanges()
      await fixture.whenStable()
      return { fixture, el }
    }

    it('tras un envío inválido el foco pasa al resumen con enlaces a cada campo', async () => {
      const { el } = await invalid()
      const summary = el.querySelector<HTMLElement>('#error-summary')!
      expect(document.activeElement).toBe(summary)
      expect(summary.getAttribute('tabindex')).toBe('-1')
      expect(summary.textContent).toContain('Hay 2 errores en el formulario')
      const links = Array.from(summary.querySelectorAll('a'))
      expect(links.map(l => l.getAttribute('href'))).toEqual(['#dish-name', '#dish-price'])
    })

    it('activar un enlace del resumen mueve el foco al campo', async () => {
      const { el } = await invalid()
      el.querySelector<HTMLAnchorElement>('#error-summary a')!.click()
      expect(document.activeElement).toBe(el.querySelector('#dish-name'))
    })

    it('el error de la API se muestra con role="alert"', async () => {
      const { fixture, el } = await invalid()
      fixture.componentInstance.error.set('Error al guardar el plato.')
      fixture.detectChanges()
      const alert = el.querySelector('[role="alert"]')
      expect(alert?.textContent).toContain('Error al guardar el plato.')
    })
  })

  describe('añadir y quitar ingredientes', () => {
    async function ready(existing: { ingredientId: string, quantity: number }[] = []) {
      const fixture = await createComponent()
      fixture.componentInstance.form.ingredients = existing
      await loadIngredients(fixture)
      const el = fixture.nativeElement as HTMLElement
      const settle = async () => {
        await fixture.whenStable()
        fixture.detectChanges()
        await fixture.whenStable()
      }
      const click = async (selector: string) => {
        el.querySelector<HTMLElement>(selector)!.click()
        await settle()
      }
      return { fixture, el, click }
    }

    it('añadir sin ingrediente seleccionado muestra un error asociado y no añade', async () => {
      const { fixture, el, click } = await ready()
      await click('.add-ingredient-row button')
      expect(fixture.componentInstance.form.ingredients.length).toBe(0)
      const select = el.querySelector('#dish-ingredient')!
      expect(select.getAttribute('aria-invalid')).toBe('true')
      expect(select.getAttribute('aria-describedby')).toBe('dish-ingredient-error')
      expect(el.querySelector('#dish-ingredient-error')?.textContent).toContain('Selecciona un ingrediente')
    })

    it('añadir con cantidad ≤ 0 muestra un error asociado y no añade', async () => {
      const { fixture, el, click } = await ready()
      fixture.componentInstance.newIngredientId = 'i1'
      fixture.componentInstance.newIngredientQty = 0
      await click('.add-ingredient-row button')
      expect(fixture.componentInstance.form.ingredients.length).toBe(0)
      const qty = el.querySelector('#dish-ingredient-qty')!
      expect(qty.getAttribute('aria-invalid')).toBe('true')
      expect(qty.getAttribute('aria-describedby')).toBe('dish-ingredient-qty-error')
      expect(el.querySelector('#dish-ingredient-qty-error')?.textContent).toContain('La cantidad debe ser mayor que 0')
    })

    it('añadir uno válido lo lista, limpia, enfoca el select y lo anuncia', async () => {
      const { fixture, el, click } = await ready()
      fixture.componentInstance.newIngredientId = 'i1'
      fixture.componentInstance.newIngredientQty = 3
      await click('.add-ingredient-row button')
      expect(el.querySelectorAll('.ingredient-chip').length).toBe(1)
      expect(fixture.componentInstance.newIngredientId).toBe('')
      expect(document.activeElement).toBe(el.querySelector('#dish-ingredient'))
      expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain('Ingrediente Tomate añadido')
    })

    it('quitar uno lo elimina, anuncia y enfoca el siguiente botón de quitar', async () => {
      const { el, click } = await ready([{ ingredientId: 'i1', quantity: 1 }, { ingredientId: 'i2', quantity: 1 }])
      await click('.ingredient-chip button')
      expect(el.querySelectorAll('.ingredient-chip').length).toBe(1)
      expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain('Ingrediente Tomate quitado')
      expect(document.activeElement).toBe(el.querySelector('.ingredient-chip button'))
    })

    it('quitar el último enfoca el select de ingrediente', async () => {
      const { el, click } = await ready([{ ingredientId: 'i1', quantity: 1 }])
      await click('.ingredient-chip button')
      expect(el.querySelectorAll('.ingredient-chip').length).toBe(0)
      expect(document.activeElement).toBe(el.querySelector('#dish-ingredient'))
    })
  })

  describe('estado de guardado', () => {
    it('mientras carga: aria-busy, "Guardando...", sin disabled y sin doble envío', async () => {
      const fixture = await createComponent()
      const create = vi.spyOn(TestBed.inject(DishStore), 'create').mockResolvedValue()
      fixture.componentInstance.form.name = 'Paella'
      fixture.componentInstance.form.price = 12
      fixture.componentInstance.loading.set(true)
      fixture.detectChanges()
      const el = fixture.nativeElement as HTMLElement
      expect(el.querySelector('form')?.getAttribute('aria-busy')).toBe('true')
      const button = el.querySelector<HTMLButtonElement>('button[type="submit"]')!
      expect(button.textContent).toContain('Guardando...')
      expect(button.disabled).toBe(false)
      expect(button.getAttribute('aria-disabled')).toBe('true')
      button.focus()
      expect(document.activeElement).toBe(button)
      await fixture.componentInstance.onSubmit()
      expect(create).not.toHaveBeenCalled()
    })
  })
})
