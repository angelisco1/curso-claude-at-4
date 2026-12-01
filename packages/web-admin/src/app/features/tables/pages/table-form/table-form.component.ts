import { Component, inject, OnInit, signal } from '@angular/core'
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { TableStore } from '../../store/table.store'
import { TableService } from '../../services/table.service'

function integerMin1(control: AbstractControl): ValidationErrors | null {
  const v = control.value
  if (v === null || v === undefined || v === '') return { required: true }
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) return { integerMin1: true }
  return null
}

@Component({
  selector: 'app-table-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './table-form.component.html',
  styleUrl: './table-form.component.css'
})
export class TableFormComponent implements OnInit {
  readonly store = inject(TableStore)
  private readonly service = inject(TableService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)

  isEditing = false
  tableId: string | null = null
  restaurantId = ''
  loading = signal(false)
  loadError = signal<string | null>(null)
  submitted = signal(false)

  form = new FormGroup({
    number: new FormControl<number | null>(null, integerMin1),
    description: new FormControl<string>('', { nonNullable: true }),
    capacity: new FormControl<number | null>(null, integerMin1)
  })

  get pageTitle(): string {
    return this.isEditing ? 'Editar mesa' : 'Nueva mesa'
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/tables`
  }

  ngOnInit(): void {
    this.store.clearError()
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    const id = this.route.snapshot.paramMap.get('id')
    if (id && this.restaurantId) {
      this.isEditing = true
      this.tableId = id
      void this.loadTable()
    }
  }

  private async loadTable(): Promise<void> {
    this.loading.set(true)
    try {
      const tables = await firstValueFrom(this.service.getAll(this.restaurantId))
      const found = tables.find(t => t.id === this.tableId)
      if (found) {
        this.form.setValue({ number: found.number, description: found.description, capacity: found.capacity })
      } else {
        this.loadError.set('No se encontró la mesa.')
      }
    } catch {
      this.loadError.set('No se pudo cargar la mesa.')
    } finally {
      this.loading.set(false)
    }
  }

  fieldError(name: 'number' | 'capacity'): string | null {
    const control = this.form.controls[name]
    if (!this.submitted() || !control.invalid) return null
    const label = name === 'number' ? 'número de mesa' : 'capacidad'
    return control.errors?.['required']
      ? `El ${label} es obligatorio.`
      : `El ${label} debe ser un número entero mayor o igual que 1.`
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true)
    this.store.clearError()
    if (this.form.invalid) return
    const { number, description, capacity } = this.form.getRawValue()
    const dto = { number: number as number, description: description.trim(), capacity: capacity as number }
    this.loading.set(true)
    const ok = this.isEditing && this.tableId
      ? await this.store.update(this.restaurantId, this.tableId, dto)
      : await this.store.create(this.restaurantId, dto)
    this.loading.set(false)
    if (ok) {
      this.router.navigate(['/restaurants', this.restaurantId, 'tables'])
    }
  }
}
