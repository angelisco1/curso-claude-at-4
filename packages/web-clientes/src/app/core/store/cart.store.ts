import { Injectable, signal, computed } from '@angular/core'

export interface Dish {
  id: string
  name: string
  description: string | null
  price: number
  category: string
  available: boolean
  restaurantId: string
  ingredients: { ingredientId: string; quantity: number }[]
}

export interface SelectedTable {
  restaurantId: string
  tableId: string
  tableNumber: number
}

const TABLE_STORAGE_KEY = 'resttek.clientes.table'

function readStoredTable(): SelectedTable | null {
  try {
    const raw = sessionStorage.getItem(TABLE_STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw)
    if (typeof value?.restaurantId === 'string' && typeof value?.tableId === 'string' && typeof value?.tableNumber === 'number') {
      return { restaurantId: value.restaurantId, tableId: value.tableId, tableNumber: value.tableNumber }
    }
    return null
  } catch {
    return null
  }
}

function writeStoredTable(table: SelectedTable | null): void {
  try {
    if (table) {
      sessionStorage.setItem(TABLE_STORAGE_KEY, JSON.stringify(table))
    } else {
      sessionStorage.removeItem(TABLE_STORAGE_KEY)
    }
  } catch {
    // Almacenamiento no disponible: la mesa solo se conserva en memoria
  }
}

export interface CartItem {
  dish: Dish
  quantity: number
  notes: string
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _items = signal<CartItem[]>([])
  private readonly _restaurantId = signal<string | null>(null)
  private readonly _table = signal<SelectedTable | null>(readStoredTable())

  readonly items = this._items.asReadonly()
  readonly restaurantId = this._restaurantId.asReadonly()
  readonly tableId = computed(() => this._table()?.tableId ?? null)
  readonly tableNumber = computed(() => this._table()?.tableNumber ?? null)
  readonly tableRestaurantId = computed(() => this._table()?.restaurantId ?? null)

  readonly total = computed(() =>
    this._items().reduce((sum, item) => sum + item.dish.price * item.quantity, 0)
  )

  readonly itemCount = computed(() =>
    this._items().reduce((count, item) => count + item.quantity, 0)
  )

  addItem(dish: Dish, quantity: number = 1, notes: string = ''): void {
    if (this.tableRestaurantId() && this.tableRestaurantId() !== dish.restaurantId) {
      this.clearTable()
    }
    if (this._restaurantId() && this._restaurantId() !== dish.restaurantId) {
      this._items.set([])
    }
    this._restaurantId.set(dish.restaurantId)

    const existingIndex = this._items().findIndex(
      item => item.dish.id === dish.id && item.notes === notes
    )

    if (existingIndex >= 0) {
      const items = [...this._items()]
      items[existingIndex] = {
        ...items[existingIndex],
        quantity: items[existingIndex].quantity + quantity
      }
      this._items.set(items)
    } else {
      this._items.update(items => [...items, { dish, quantity, notes }])
    }
  }

  removeItem(dishId: string): void {
    const items = this._items().filter(item => item.dish.id !== dishId)
    this._items.set(items)
    if (items.length === 0) {
      this._restaurantId.set(null)
    }
  }

  updateQuantity(dishId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(dishId)
      return
    }
    const items = this._items().map(item =>
      item.dish.id === dishId ? { ...item, quantity } : item
    )
    this._items.set(items)
  }

  clear(): void {
    this._items.set([])
    this._restaurantId.set(null)
  }

  selectTable(restaurantId: string, tableId: string, tableNumber: number): void {
    if (this._restaurantId() && this._restaurantId() !== restaurantId) {
      this._items.set([])
      this._restaurantId.set(null)
    }
    const table = { restaurantId, tableId, tableNumber }
    this._table.set(table)
    writeStoredTable(table)
  }

  clearTable(): void {
    this._table.set(null)
    writeStoredTable(null)
  }
}
