import { Component, computed, inject, OnInit, signal } from '@angular/core'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { TableService } from '../../core/services/table.service'
import { RestaurantService } from '../../core/services/restaurant.service'
import { CartStore } from '../../core/store/cart.store'
import { PublicTable } from '../../core/models/table.model'
import { Restaurant } from '../../core/models/restaurant.model'
import { TableMapComponent } from './table-map.component'
import { BookingStepsComponent } from './booking-steps.component'
import { SelectedTableInfo, SelectedTablePanelComponent } from './selected-table-panel.component'
import { GENERIC_ERROR_MESSAGE, isTableUnavailable, TABLE_UNAVAILABLE_MESSAGE } from './table-errors'

type Mode = 'elegir' | 'reserva'

const CHIPS = [
  { value: 0, label: 'Todas' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
  { value: 6, label: '6+' }
]

@Component({
  selector: 'app-table-selection',
  standalone: true,
  imports: [RouterLink, TableMapComponent, BookingStepsComponent, SelectedTablePanelComponent],
  template: `
    <div class="page">
      <header class="page-head">
        <a routerLink="/restaurants" class="back">← Volver a restaurantes</a>
        <div class="title-row">
          <div class="title">
            <h1>{{ restaurant()?.name ?? 'Cargando...' }}</h1>
            <p class="subtitle">{{ subtitle() }}</p>
          </div>
          <app-booking-steps [current]="2" />
        </div>
      </header>

      <div class="tabs" role="group" aria-label="¿Cómo quieres elegir mesa?">
        <button type="button" [attr.aria-pressed]="mode() === 'elegir'" (click)="setMode('elegir')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="1.5"></rect><path d="M7 15v4M17 15v4M8 5h8"></path></svg>
          Elegir una mesa libre
        </button>
        <button type="button" [attr.aria-pressed]="mode() === 'reserva'" (click)="setMode('reserva')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"></rect><path d="M8 3v4M16 3v4M4 10h16"></path><path d="M9 15l2 2 4-4"></path></svg>
          Tengo una reserva
        </button>
      </div>

      <div class="layout">
        <section class="main">
          @if (mode() === 'elegir') {
            <div class="filter-row">
              <div class="chips" role="group" aria-label="Filtrar por número de personas">
                <span class="chips-label">Personas</span>
                @for (c of chips; track c.value) {
                  <button type="button" [attr.aria-pressed]="people() === c.value" (click)="setPeople(c.value)">{{ c.label }}</button>
                }
              </div>
              <span class="free-label">{{ freeLabel() }}</span>
            </div>
          }

          @if (actionError()) {
            <p class="alert" role="alert">{{ actionError() }}</p>
          }

          @if (loading()) {
            <p class="loading" role="status">Cargando mesas...</p>
          } @else if (loadError()) {
            <p class="alert" role="alert">{{ loadError() }}</p>
          } @else {
            <app-table-map
              [tables]="tables()"
              [selectedId]="selectedId()"
              [people]="mode() === 'elegir' ? people() : 0"
              [selectable]="mode() === 'elegir'"
              (pick)="selectTable($event)" />
          }
        </section>

        <app-selected-table-panel
          [table]="selectedInfo()"
          [emptyHint]="emptyHint()"
          [busy]="busy()"
          (continue)="continueToMenu()"
          (clear)="clearSelection()" />
      </div>
    </div>
  `,
  styles: [`
    .page { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .page-head { display: flex; flex-direction: column; gap: 10px; }
    .back { font-size: 13px; width: fit-content; color: var(--text-secondary); }
    .back:hover { color: var(--text-primary); }
    .title-row { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .title { display: flex; flex-direction: column; gap: 4px; }
    h1 { margin: 0; font-size: 24px; font-weight: 600; }
    .subtitle { margin: 0; color: var(--text-secondary); }
    .tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 10px; width: fit-content; }
    .tabs button { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-radius: 7px; font-size: 14px; font-weight: 500; cursor: pointer; border: none; background: transparent; color: var(--text-secondary); font-family: inherit; }
    .tabs button[aria-pressed="true"] { background: #24262e; color: var(--text-primary); box-shadow: inset 0 0 0 1px #34363f; }
    button:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid var(--green-light); outline-offset: 2px; }
    .layout { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .main { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
    .filter-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .chips-label { color: var(--text-secondary); font-size: 13px; margin-right: 4px; }
    .chips button { min-width: 44px; height: 36px; padding: 0 14px; border-radius: 18px; font-size: 13px; font-weight: 500; cursor: pointer; background: var(--bg-card); color: #c4c7cf; border: 1px solid #2e3039; font-family: inherit; }
    .chips button[aria-pressed="true"] { background: #3ec15c; color: #0b0c10; border-color: #3ec15c; }
    .free-label { color: var(--text-secondary); font-size: 13px; }
    .alert { margin: 0; color: #fca5a5; font-size: 13px; }
    .loading { margin: 0; color: var(--text-secondary); }
  `]
})
export class TableSelectionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly tableService = inject(TableService)
  private readonly restaurantService = inject(RestaurantService)
  private readonly cartStore = inject(CartStore)

  protected readonly chips = CHIPS

  readonly restaurantId = signal('')
  readonly restaurant = signal<Restaurant | null>(null)
  readonly tables = signal<PublicTable[]>([])
  readonly loading = signal(true)
  readonly loadError = signal<string | null>(null)
  readonly mode = signal<Mode>('elegir')
  readonly people = signal(0)
  readonly selectedId = signal<string | null>(null)
  readonly actionError = signal<string | null>(null)
  readonly busy = signal(false)

  readonly subtitle = computed(() => {
    const address = this.restaurant()?.address
    const hint = 'Elige dónde vas a sentarte antes de pedir'
    return address ? `${address} · ${hint}` : hint
  })

  readonly selectedTable = computed(() => this.tables().find(t => t.id === this.selectedId()) ?? null)

  readonly selectedInfo = computed<SelectedTableInfo | null>(() => {
    const table = this.selectedTable()
    return table ? { number: table.number, capacity: table.capacity, origin: 'Elegida en sala' } : null
  })

  readonly emptyHint = computed(() =>
    this.mode() === 'elegir'
      ? 'Toca una mesa libre del plano para elegirla.'
      : 'Valida tu código y te asignaremos la mesa reservada.'
  )

  readonly freeLabel = computed(() => {
    const people = this.people()
    const free = this.tables().filter(t => t.status === 'libre' && (people === 0 || t.capacity >= people)).length
    const base = `${free} ${free === 1 ? 'mesa libre' : 'mesas libres'}`
    if (people === 0) return base
    const amount = people === 6 ? '6 o más' : `${people}`
    return `${base} para ${amount} ${people === 1 ? 'persona' : 'personas'}`
  })

  ngOnInit(): void {
    const restaurantId = this.route.snapshot.paramMap.get('id')!
    this.restaurantId.set(restaurantId)
    this.restaurantService.getById(restaurantId).subscribe({
      next: restaurant => this.restaurant.set(restaurant),
      error: () => {}
    })
    this.loadTables()
  }

  setMode(mode: Mode): void {
    if (this.mode() === mode) return
    this.mode.set(mode)
    this.people.set(0)
    this.selectedId.set(null)
    this.actionError.set(null)
  }

  setPeople(people: number): void {
    this.people.set(people)
    const selected = this.selectedTable()
    if (selected && people > 0 && selected.capacity < people) {
      this.selectedId.set(null)
    }
  }

  selectTable(table: PublicTable): void {
    this.selectedId.set(table.id)
    this.actionError.set(null)
  }

  clearSelection(): void {
    this.selectedId.set(null)
  }

  continueToMenu(): void {
    const table = this.selectedTable()
    if (!table || this.busy()) return
    const restaurantId = this.restaurantId()
    const people = this.people() === 0 ? undefined : this.people()
    this.busy.set(true)
    this.actionError.set(null)
    this.tableService.occupy(restaurantId, table.id, people).subscribe({
      next: () => {
        this.busy.set(false)
        this.cartStore.selectTable(restaurantId, table.id, table.number)
        this.router.navigate(['/restaurants', restaurantId])
      },
      error: err => {
        this.busy.set(false)
        if (isTableUnavailable(err)) {
          this.actionError.set(TABLE_UNAVAILABLE_MESSAGE)
          this.selectedId.set(null)
          this.loadTables()
        } else {
          this.actionError.set(GENERIC_ERROR_MESSAGE)
        }
      }
    })
  }

  private loadTables(): void {
    this.loading.set(true)
    this.loadError.set(null)
    this.tableService.getTables(this.restaurantId()).subscribe({
      next: tables => {
        this.tables.set(tables)
        this.loading.set(false)
      },
      error: () => {
        this.loadError.set('No se pudieron cargar las mesas del restaurante.')
        this.loading.set(false)
      }
    })
  }
}
