import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { CartStore } from './cart.store'

describe('CartStore', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] })
  })

  it('se puede instanciar y empieza vacío', () => {
    const store = TestBed.inject(CartStore)
    expect(store.items()).toEqual([])
    expect(store.itemCount()).toBe(0)
    expect(store.restaurantId()).toBeNull()
  })
})
