import { afterNextRender, Component, computed, ElementRef, inject, Injector, OnInit, signal, viewChild } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { DishStore } from '../../store/dish.store'
import { DishService } from '../../services/dish.service'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'
import type { CreateDishDto, DishCategory } from '../../models/dish.model'

export type IngredientErrors = Partial<Record<'ingredient' | 'quantity', string>>
export type FieldErrors = Partial<Record<'name' | 'price', string>>

@Component({
  selector: 'app-dish-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './dish-form.component.html',
  styleUrl: './dish-form.component.css'
})
export class DishFormComponent implements OnInit {
  private readonly store = inject(DishStore)
  private readonly service = inject(DishService)
  readonly ingredientStore = inject(IngredientStore)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)

  isEditing = false
  dishId: string | null = null
  restaurantId: string = ''
  loading = signal(false)
  error = signal<string | null>(null)

  fieldErrors = signal<FieldErrors>({})
  ingredientErrors = signal<IngredientErrors>({})
  statusMessage = signal('')
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly injector = inject(Injector)
  private readonly errorSummary = viewChild<ElementRef<HTMLElement>>('errorSummary')

  private static readonly FIELD_IDS: Record<keyof FieldErrors, string> = {
    name: 'dish-name',
    price: 'dish-price'
  }

  errorList = computed(() =>
    (Object.keys(this.fieldErrors()) as (keyof FieldErrors)[]).map(field => ({
      fieldId: DishFormComponent.FIELD_IDS[field],
      message: this.fieldErrors()[field]!
    }))
  )

  get summaryTitle(): string {
    const n = this.errorList().length
    return n === 1 ? 'Hay 1 error en el formulario' : `Hay ${n} errores en el formulario`
  }

  focusField(event: Event, fieldId: string): void {
    event.preventDefault()
    document.getElementById(fieldId)?.focus()
  }

  categories: DishCategory[] = ['entrante', 'principal', 'postre', 'bebida']

  form: CreateDishDto = {
    name: '',
    description: null,
    price: 0,
    category: 'principal',
    available: true,
    ingredients: []
  }

  newIngredientId = ''
  newIngredientQty = 1

  get pageTitle(): string {
    return this.isEditing ? 'Editar plato' : 'Nuevo plato'
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/dishes`
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      'entrante': 'Entrante',
      'principal': 'Principal',
      'postre': 'Postre',
      'bebida': 'Bebida'
    }
    return labels[category] ?? category
  }

  ngOnInit(): void {
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    const id = this.route.snapshot.paramMap.get('id')

    if (this.restaurantId) {
      this.ingredientStore.loadByRestaurant(this.restaurantId)
    }

    if (id && this.restaurantId) {
      this.isEditing = true
      this.dishId = id
      this.loadDish()
    }
  }

  private async loadDish(): Promise<void> {
    this.loading.set(true)
    try {
      const dish = await firstValueFrom(this.service.getById(this.restaurantId, this.dishId!))
      this.form = {
        name: dish.name,
        description: dish.description,
        price: dish.price,
        category: dish.category,
        available: dish.available,
        ingredients: [...dish.ingredients]
      }
    } catch {
      this.error.set('No se pudo cargar el plato.')
    } finally {
      this.loading.set(false)
    }
  }

  addIngredient(): void {
    const errors: IngredientErrors = {}
    if (!this.newIngredientId) errors.ingredient = 'Selecciona un ingrediente'
    else if (this.form.ingredients.some(i => i.ingredientId === this.newIngredientId)) {
      errors.ingredient = 'Este ingrediente ya está añadido'
    }
    if (!(this.newIngredientQty > 0)) errors.quantity = 'La cantidad debe ser mayor que 0'
    this.ingredientErrors.set(errors)
    if (errors.ingredient || errors.quantity) return

    const id = this.newIngredientId
    this.form.ingredients = [
      ...this.form.ingredients,
      { ingredientId: id, quantity: this.newIngredientQty }
    ]
    this.newIngredientId = ''
    this.newIngredientQty = 1
    this.statusMessage.set(`Ingrediente ${this.getIngredientLabel(id)} añadido`)
    this.focusAfterRender(() => document.getElementById('dish-ingredient'))
  }

  removeIngredient(ingredientId: string): void {
    const index = this.form.ingredients.findIndex(i => i.ingredientId === ingredientId)
    this.statusMessage.set(`Ingrediente ${this.getIngredientLabel(ingredientId)} quitado`)
    this.form.ingredients = this.form.ingredients.filter(i => i.ingredientId !== ingredientId)
    this.focusAfterRender(() => {
      const buttons = this.host.nativeElement.querySelectorAll<HTMLElement>('.chip-remove')
      return buttons[Math.min(index, buttons.length - 1)] ?? document.getElementById('dish-ingredient')
    })
  }

  clearIngredientError(field: keyof IngredientErrors): void {
    if (!this.ingredientErrors()[field]) return
    this.ingredientErrors.update(errors => {
      const { [field]: _removed, ...rest } = errors
      return rest
    })
  }

  private focusAfterRender(target: () => HTMLElement | null): void {
    afterNextRender(() => target()?.focus(), { injector: this.injector })
  }

  private getIngredientLabel(ingredientId: string): string {
    return this.ingredientStore.ingredients().find(i => i.id === ingredientId)?.name ?? ingredientId
  }

  getIngredientName(ingredientId: string): string {
    const ingredient = this.ingredientStore.ingredients().find(i => i.id === ingredientId)
    return ingredient ? `${ingredient.name} (${ingredient.unit})` : ingredientId
  }

  clearFieldError(field: keyof FieldErrors): void {
    if (!this.fieldErrors()[field]) return
    this.fieldErrors.update(errors => {
      const { [field]: _removed, ...rest } = errors
      return rest
    })
  }

  private validate(): boolean {
    const errors: FieldErrors = {}
    if (!this.form.name?.trim()) errors.name = 'El nombre es obligatorio'
    if (!(this.form.price > 0)) errors.price = 'El precio debe ser mayor que 0'
    this.fieldErrors.set(errors)
    return Object.keys(errors).length === 0
  }

  async onSubmit(): Promise<void> {
    if (this.loading()) return
    this.error.set(null)
    if (!this.validate()) {
      afterNextRender(() => this.errorSummary()?.nativeElement.focus(), { injector: this.injector })
      return
    }
    this.loading.set(true)
    try {
      if (this.isEditing && this.dishId) {
        await this.store.update(this.restaurantId, this.dishId, this.form)
      } else {
        await this.store.create(this.restaurantId, this.form)
      }
      this.router.navigate(['/restaurants', this.restaurantId, 'dishes'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al guardar el plato.')
    } finally {
      this.loading.set(false)
    }
  }
}
