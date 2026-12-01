import { Component, computed, input, output } from '@angular/core'
import { PublicTable, TableStatus } from '../../core/models/table.model'

const STATUS_LABEL: Record<TableStatus, string> = {
  libre: 'Libre',
  reservada: 'Reservada',
  ocupada: 'Ocupada'
}

const WIDTH: Record<number, number> = { 1: 56, 2: 76, 3: 92, 4: 108, 6: 148, 8: 188 }

function tableWidth(capacity: number): number {
  return WIDTH[capacity] ?? Math.min(240, 56 + (capacity - 1) * 19)
}

interface TableView {
  table: PublicTable
  look: TableStatus | 'mine'
  label: string
  ariaLabel: string
  selected: boolean
  enabled: boolean
  dim: boolean
  width: number
  top: number[]
  bottom: number[]
}

@Component({
  selector: 'app-table-map',
  standalone: true,
  template: `
    <div class="legend">
      <span><span class="swatch libre"></span>Libre</span>
      <span><span class="swatch reservada"></span>Reservada</span>
      <span><span class="swatch ocupada"></span>Ocupada</span>
      <span><span class="swatch mine"></span>Tu mesa</span>
    </div>

    <div class="map">
      <div class="map-header">
        <h3>Mesas del restaurante</h3>
        <span class="summary">{{ summary() }}</span>
      </div>
      <div class="grid">
        @for (v of views(); track v.table.id) {
          <button
            type="button"
            class="table"
            [class.dim]="v.dim"
            [class.enabled]="v.enabled"
            [disabled]="!v.enabled"
            [attr.aria-pressed]="v.selected"
            [attr.aria-label]="v.ariaLabel"
            (click)="onPick(v)">
            <span class="seats seats-top">
              @for (s of v.top; track $index) { <span class="seat" [class]="v.look"></span> }
            </span>
            <span class="surface" [class]="v.look" [style.width.px]="v.width">
              <span class="short">M{{ v.table.number }}</span>
              <span class="people">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1-4 4-6 8-6s7 2 8 6"></path></svg>
                <span class="cap">{{ v.table.capacity }}</span>
              </span>
            </span>
            <span class="seats seats-bottom">
              @for (s of v.bottom; track $index) { <span class="seat" [class]="v.look"></span> }
            </span>
            <span class="status" [class]="v.look">{{ v.label }}</span>
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 16px; }
    .legend { display: flex; flex-wrap: wrap; gap: 18px; font-size: 13px; color: #c4c7cf; }
    .legend > span { display: flex; align-items: center; gap: 8px; }
    .swatch { width: 16px; height: 12px; border-radius: 3px; box-sizing: border-box; }
    .map { background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 12px; padding: 18px 20px 22px; display: flex; flex-direction: column; gap: 16px; }
    .map-header { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .map-header h3 { margin: 0; font-size: 15px; font-weight: 600; }
    .summary { font-size: 13px; color: var(--text-secondary); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 24px 20px; align-items: end; justify-items: center; }
    .table { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px; background: transparent; border: none; border-radius: 12px; color: inherit; cursor: default; font-family: inherit; }
    .table.enabled { cursor: pointer; }
    .table.enabled:hover .surface { filter: brightness(1.2); }
    .table:focus-visible { outline: 2px solid var(--green-light); outline-offset: 2px; }
    .table.dim { opacity: 0.3; }
    .seats { display: flex; gap: 8px; height: 8px; }
    .seat { width: 16px; height: 6px; border-radius: 3px; }
    .surface { height: 56px; border-radius: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; box-sizing: border-box; }
    .short { font-size: 15px; font-weight: 700; }
    .people { font-size: 11px; display: flex; align-items: center; gap: 3px; }
    .status { font-size: 11px; font-weight: 600; letter-spacing: 0.02em; margin-top: 2px; }
    .libre.surface, .libre.swatch { background: rgba(74,222,128,0.12); border: 2px solid #4ade80; color: #e8e9ed; }
    .reservada.surface, .reservada.swatch { background: rgba(245,181,68,0.10); border: 2px dashed #f5b544; color: #f5d08a; }
    .ocupada.surface, .ocupada.swatch { background: #22242c; border: 2px solid #3a3d47; color: #9a9ea8; }
    .mine.surface, .mine.swatch { background: #3ec15c; border: 2px solid #3ec15c; color: #0b0c10; }
    .libre.seat { background: #4ade80; } .reservada.seat { background: #f5b544; }
    .ocupada.seat { background: #3a3d47; } .mine.seat { background: #3ec15c; }
    .libre.status, .mine.status { color: #4ade80; } .reservada.status { color: #f5b544; }
    .ocupada.status { color: #9a9ea8; }
  `]
})
export class TableMapComponent {
  readonly tables = input.required<PublicTable[]>()
  readonly selectedId = input<string | null>(null)
  readonly people = input<number>(0)
  readonly selectable = input<boolean>(true)
  readonly pick = output<PublicTable>()

  readonly views = computed<TableView[]>(() => {
    const people = this.people()
    const selectable = this.selectable()
    const selectedId = this.selectedId()
    return this.tables().map(table => {
      const selected = table.id === selectedId
      const matches = people === 0 || table.capacity >= people
      const look = selected ? 'mine' : table.status
      const label = selected ? 'Tu mesa' : STATUS_LABEL[table.status]
      const dim = !selected && (selectable ? !matches : selectedId !== null)
      const persons = table.capacity === 1 ? 'persona' : 'personas'
      return {
        table,
        look,
        label,
        ariaLabel: `Mesa ${table.number}, ${table.capacity} ${persons}, ${label}`,
        selected,
        enabled: selectable && table.status === 'libre' && matches,
        dim,
        width: tableWidth(table.capacity),
        top: Array.from({ length: Math.ceil(table.capacity / 2) }, (_, i) => i),
        bottom: Array.from({ length: Math.floor(table.capacity / 2) }, (_, i) => i)
      }
    })
  })

  readonly summary = computed(() => {
    const tables = this.tables()
    const free = tables.filter(t => t.status === 'libre').length
    return `${tables.length} mesas · ${free} libres`
  })

  onPick(view: TableView): void {
    if (view.enabled) {
      this.pick.emit(view.table)
    }
  }
}
