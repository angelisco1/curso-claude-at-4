import { Injectable, inject, signal } from '@angular/core'
import { firstValueFrom } from 'rxjs'
import { TableService } from '../services/table.service'
import type { Table, TableStatus, CreateTableDto, UpdateTableDto } from '../models/table.model'

@Injectable({ providedIn: 'root' })
export class TableStore {
  private readonly service = inject(TableService)

  private readonly _tables = signal<Table[]>([])
  private readonly _loading = signal(false)
  private readonly _error = signal<string | null>(null)

  readonly tables = this._tables.asReadonly()
  readonly loading = this._loading.asReadonly()
  readonly error = this._error.asReadonly()

  async load(restaurantId: string): Promise<void> {
    this._loading.set(true)
    this._error.set(null)
    try {
      this._tables.set(await firstValueFrom(this.service.getAll(restaurantId)))
    } catch {
      this._error.set('No se pudieron cargar las mesas.')
    } finally {
      this._loading.set(false)
    }
  }

  async create(restaurantId: string, dto: CreateTableDto): Promise<boolean> {
    return this.run(async () => {
      const table = await firstValueFrom(this.service.create(restaurantId, dto))
      this._tables.update(list => [...list, table])
    }, 'No se pudo guardar la mesa.')
  }

  async update(restaurantId: string, id: string, dto: UpdateTableDto): Promise<boolean> {
    return this.run(async () => {
      const updated = await firstValueFrom(this.service.update(restaurantId, id, dto))
      this.replace(updated)
    }, 'No se pudo guardar la mesa.')
  }

  async delete(restaurantId: string, id: string): Promise<boolean> {
    return this.run(async () => {
      await firstValueFrom(this.service.delete(restaurantId, id))
      this._tables.update(list => list.filter(t => t.id !== id))
    }, 'No se pudo eliminar la mesa.')
  }

  async updateStatus(restaurantId: string, id: string, status: TableStatus): Promise<boolean> {
    return this.run(async () => {
      const updated = await firstValueFrom(this.service.updateStatus(restaurantId, id, status))
      this.replace(updated)
    }, 'No se pudo cambiar el estado de la mesa.')
  }

  clearError(): void {
    this._error.set(null)
  }

  private replace(table: Table): void {
    this._tables.update(list => list.map(t => (t.id === table.id ? table : t)))
  }

  private async run(action: () => Promise<void>, fallback: string): Promise<boolean> {
    this._error.set(null)
    try {
      await action()
      return true
    } catch (err: any) {
      this._error.set(err?.error?.message ?? err?.error?.error ?? fallback)
      return false
    }
  }
}
