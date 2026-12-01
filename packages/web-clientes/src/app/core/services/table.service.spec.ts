import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { API_URL } from '@resttek/web-shared'
import { TableService } from './table.service'
import { PublicTable, ReservedTable } from '../models/table.model'

describe('TableService', () => {
  let service: TableService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/v1' }
      ]
    })
    service = TestBed.inject(TableService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('getTables hace GET al listado público de mesas', () => {
    const tables: PublicTable[] = [{ id: 't1', number: 1, description: '', capacity: 4, status: 'libre' }]
    let result: PublicTable[] | undefined
    service.getTables('rest-1').subscribe(r => (result = r))
    const req = http.expectOne('/api/v1/public/restaurants/rest-1/tables')
    expect(req.request.method).toBe('GET')
    req.flush(tables)
    expect(result).toEqual(tables)
  })

  it('occupy hace POST con { people } cuando se indica', () => {
    service.occupy('rest-1', 't1', 5).subscribe()
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables/t1/occupy')
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ people: 5 })
    req.flush({})
  })

  it('occupy hace POST sin people cuando no se indica', () => {
    service.occupy('rest-1', 't1').subscribe()
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables/t1/occupy')
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({})
    req.flush({})
  })

  it('validateReservation hace POST con { code }', () => {
    const reserved: ReservedTable = { id: 't7', number: 7, description: '', capacity: 4 }
    let result: ReservedTable | undefined
    service.validateReservation('rest-1', 'RT-4821').subscribe(r => (result = r))
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables/validate-reservation')
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ code: 'RT-4821' })
    req.flush(reserved)
    expect(result).toEqual(reserved)
  })

  it('occupyReserved hace POST con { code }', () => {
    service.occupyReserved('rest-1', 'RT-4821').subscribe()
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables/occupy-reserved')
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ code: 'RT-4821' })
    req.flush({})
  })
})
