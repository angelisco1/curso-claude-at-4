import { Component, DestroyRef, inject, OnInit } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ActivatedRoute, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { TableStore } from '../../store/table.store'
import type { Table, TableStatus } from '../../models/table.model'

@Component({
  selector: 'app-table-list',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './table-list.component.html',
  styleUrl: './table-list.component.css'
})
export class TableListComponent implements OnInit {
  readonly store = inject(TableStore)
  private readonly route = inject(ActivatedRoute)
  private readonly destroyRef = inject(DestroyRef)
  restaurantId = ''
  readonly statuses: TableStatus[] = ['libre', 'ocupada', 'reservada']

  ngOnInit(): void {
    this.route.parent?.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        this.restaurantId = params.get('restaurantId') ?? ''
        if (this.restaurantId) {
          this.store.load(this.restaurantId)
        }
      })
  }

  badgeClass(status: Table['status']): string {
    return `badge-${status}`
  }

  async onDelete(table: Table): Promise<void> {
    if (!this.restaurantId || table.status === 'ocupada') return
    if (confirm(`¿Estás seguro de eliminar la mesa ${table.number}?`)) {
      await this.store.delete(this.restaurantId, table.id)
    }
  }

  async onStatusChange(table: Table, status: TableStatus, select?: HTMLSelectElement): Promise<void> {
    if (!this.restaurantId || status === table.status) return
    const ok = await this.store.updateStatus(this.restaurantId, table.id, status)
    if (!ok && select) select.value = table.status
  }
}
