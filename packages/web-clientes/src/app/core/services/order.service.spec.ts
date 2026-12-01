import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { API_URL } from '@resttek/web-shared'
import { OrderService } from './order.service'

describe('OrderService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/v1' }
      ]
    })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('createOrder envía el tableId recibido', () => {
    const items = [{ dishId: 'd1', quantity: 2, notes: null }]
    TestBed.inject(OrderService).createOrder('rest-1', 't5', items).subscribe()
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/orders')
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ restaurantId: 'rest-1', tableId: 't5', items })
    req.flush({})
  })

  it('createOrder envía tableId nulo si no hay mesa', () => {
    TestBed.inject(OrderService).createOrder('rest-1', null, []).subscribe()
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/orders')
    expect(req.request.body.tableId).toBeNull()
    req.flush({})
  })
})
