import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { TableService } from './table.service'

describe('TableService', () => {
  let service: TableService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    })
    service = TestBed.inject(TableService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('getAll hace GET a restaurants/:rid/tables', () => {
    service.getAll('r1').subscribe()
    const req = http.expectOne(r => r.url.endsWith('/restaurants/r1/tables'))
    expect(req.request.method).toBe('GET')
    req.flush([])
  })

  it('create hace POST con el cuerpo', () => {
    const dto = { number: 3, description: 'Terraza', capacity: 4 }
    service.create('r1', dto).subscribe()
    const req = http.expectOne(r => r.url.endsWith('/restaurants/r1/tables'))
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual(dto)
    req.flush({})
  })

  it('update hace PUT a .../tables/:id', () => {
    const dto = { number: 3, description: '', capacity: 2 }
    service.update('r1', 't1', dto).subscribe()
    const req = http.expectOne(r => r.url.endsWith('/restaurants/r1/tables/t1'))
    expect(req.request.method).toBe('PUT')
    expect(req.request.body).toEqual(dto)
    req.flush({})
  })

  it('delete hace DELETE a .../tables/:id', () => {
    service.delete('r1', 't1').subscribe()
    const req = http.expectOne(r => r.url.endsWith('/restaurants/r1/tables/t1'))
    expect(req.request.method).toBe('DELETE')
    req.flush(null)
  })

  it('updateStatus hace PATCH a .../tables/:id/status con { status }', () => {
    service.updateStatus('r1', 't1', 'reservada').subscribe()
    const req = http.expectOne(r => r.url.endsWith('/restaurants/r1/tables/t1/status'))
    expect(req.request.method).toBe('PATCH')
    expect(req.request.body).toEqual({ status: 'reservada' })
    req.flush({})
  })
})
