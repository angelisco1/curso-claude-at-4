import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { CartStore, Dish } from './cart.store'

const STORAGE_KEY = 'resttek.clientes.table'

function dish(id: string, restaurantId: string): Dish {
  return { id, name: id, description: null, price: 10, category: 'principal', available: true, restaurantId, ingredients: [] }
}

function createStore(): CartStore {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] })
  return TestBed.inject(CartStore)
}

describe('CartStore', () => {
  beforeEach(() => sessionStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('se puede instanciar y empieza vacío', () => {
    const store = createStore()
    expect(store.items()).toEqual([])
    expect(store.itemCount()).toBe(0)
    expect(store.restaurantId()).toBeNull()
  })

  describe('mesa elegida', () => {
    it('empieza sin mesa', () => {
      const store = createStore()
      expect(store.tableId()).toBeNull()
      expect(store.tableNumber()).toBeNull()
      expect(store.tableRestaurantId()).toBeNull()
    })

    it('selectTable guarda restaurante, id y número de la mesa', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      expect(store.tableRestaurantId()).toBe('rest-1')
      expect(store.tableId()).toBe('t5')
      expect(store.tableNumber()).toBe(5)
    })

    it('clearTable deja la mesa a nulo', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.clearTable()
      expect(store.tableId()).toBeNull()
      expect(store.tableNumber()).toBeNull()
      expect(store.tableRestaurantId()).toBeNull()
    })

    it('añadir un plato de otro restaurante borra la mesa', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.addItem(dish('d1', 'rest-2'))
      expect(store.tableId()).toBeNull()
    })

    it('añadir un plato del restaurante de la mesa la conserva', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.addItem(dish('d1', 'rest-1'))
      expect(store.tableId()).toBe('t5')
    })

    it('elegir mesa en otro restaurante vacía los platos del anterior', () => {
      const store = createStore()
      store.addItem(dish('d1', 'rest-1'))
      store.selectTable('rest-2', 't9', 9)
      expect(store.items()).toEqual([])
      expect(store.tableRestaurantId()).toBe('rest-2')
    })

    it('vaciar el carrito (tras enviar el pedido) conserva la mesa', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.addItem(dish('d1', 'rest-1'))
      store.clear()
      expect(store.items()).toEqual([])
      expect(store.tableId()).toBe('t5')
    })

    it('quitar el último plato conserva la mesa', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.addItem(dish('d1', 'rest-1'))
      store.removeItem('d1')
      expect(store.tableId()).toBe('t5')
    })
  })

  describe('persistencia en sessionStorage', () => {
    it('la mesa elegida sobrevive a una recarga', () => {
      createStore().selectTable('rest-1', 't5', 5)
      const reloaded = createStore()
      expect(reloaded.tableRestaurantId()).toBe('rest-1')
      expect(reloaded.tableId()).toBe('t5')
      expect(reloaded.tableNumber()).toBe(5)
    })

    it('clearTable la borra del almacenamiento', () => {
      const store = createStore()
      store.selectTable('rest-1', 't5', 5)
      store.clearTable()
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
      expect(createStore().tableId()).toBeNull()
    })

    it('ignora datos corruptos', () => {
      sessionStorage.setItem(STORAGE_KEY, '{no es json')
      expect(createStore().tableId()).toBeNull()
    })

    it('funciona aunque el almacenamiento lance errores', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado') })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado') })
      const store = createStore()
      expect(store.tableId()).toBeNull()
      expect(() => store.selectTable('rest-1', 't5', 5)).not.toThrow()
      expect(store.tableId()).toBe('t5')
    })
  })
})
