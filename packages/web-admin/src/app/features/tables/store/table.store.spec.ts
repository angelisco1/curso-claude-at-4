import { TestBed } from '@angular/core/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { of, throwError } from 'rxjs'
import { TableStore } from './table.store'
import { TableService } from '../services/table.service'
import type { Table } from '../models/table.model'

const mk = (over: Partial<Table> = {}): Table => ({
  id: 't1', restaurantId: 'r1', number: 1, description: '', capacity: 2,
  status: 'libre', reservationCode: null, createdAt: '', updatedAt: '', ...over
})

describe('TableStore', () => {
  let store: TableStore
  let service: Record<string, ReturnType<typeof vi.fn>>

  beforeEach(() => {
    service = {
      getAll: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), updateStatus: vi.fn()
    }
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), { provide: TableService, useValue: service }]
    })
    store = TestBed.inject(TableStore)
  })

  it('load rellena la lista y desactiva loading', async () => {
    service['getAll'].mockReturnValue(of([mk(), mk({ id: 't2', number: 2 })]))
    await store.load('r1')
    expect(store.tables().length).toBe(2)
    expect(store.loading()).toBe(false)
    expect(store.error()).toBeNull()
  })

  it('load expone error si falla', async () => {
    service['getAll'].mockReturnValue(throwError(() => ({ status: 500 })))
    await store.load('r1')
    expect(store.error()).toBe('No se pudieron cargar las mesas.')
    expect(store.loading()).toBe(false)
  })

  it('create añade la mesa y devuelve true', async () => {
    service['create'].mockReturnValue(of(mk()))
    const ok = await store.create('r1', { number: 1, description: '', capacity: 2 })
    expect(ok).toBe(true)
    expect(store.tables().length).toBe(1)
  })

  it('create con fallo expone el message de la API y no cambia la lista', async () => {
    service['create'].mockReturnValue(throwError(() => ({ error: { error: 'DuplicatedTableNumberError', message: 'Número duplicado' } })))
    const ok = await store.create('r1', { number: 1, description: '', capacity: 2 })
    expect(ok).toBe(false)
    expect(store.error()).toBe('Número duplicado')
    expect(store.tables().length).toBe(0)
  })

  it('usa error.error cuando no hay message (401/403)', async () => {
    service['create'].mockReturnValue(throwError(() => ({ error: { error: 'Forbidden' } })))
    await store.create('r1', { number: 1, description: '', capacity: 2 })
    expect(store.error()).toBe('Forbidden')
  })

  it('usa texto genérico si no hay cuerpo de error', async () => {
    service['create'].mockReturnValue(throwError(() => ({ status: 0 })))
    await store.create('r1', { number: 1, description: '', capacity: 2 })
    expect(store.error()).toBe('No se pudo guardar la mesa.')
  })

  it('update sustituye la mesa', async () => {
    service['getAll'].mockReturnValue(of([mk()]))
    await store.load('r1')
    service['update'].mockReturnValue(of(mk({ capacity: 6 })))
    await store.update('r1', 't1', { number: 1, description: '', capacity: 6 })
    expect(store.tables()[0].capacity).toBe(6)
  })

  it('delete elimina la mesa', async () => {
    service['getAll'].mockReturnValue(of([mk()]))
    await store.load('r1')
    service['delete'].mockReturnValue(of(undefined))
    expect(await store.delete('r1', 't1')).toBe(true)
    expect(store.tables().length).toBe(0)
  })

  it('delete de una mesa ocupada falla: error expuesto y lista intacta', async () => {
    service['getAll'].mockReturnValue(of([mk({ status: 'ocupada' })]))
    await store.load('r1')
    service['delete'].mockReturnValue(throwError(() => ({ error: { message: 'La mesa está ocupada' } })))
    expect(await store.delete('r1', 't1')).toBe(false)
    expect(store.error()).toBe('La mesa está ocupada')
    expect(store.tables().length).toBe(1)
  })

  it('updateStatus sustituye la mesa con el código devuelto', async () => {
    service['getAll'].mockReturnValue(of([mk()]))
    await store.load('r1')
    service['updateStatus'].mockReturnValue(of(mk({ status: 'reservada', reservationCode: 'RT-1234' })))
    await store.updateStatus('r1', 't1', 'reservada')
    expect(store.tables()[0].reservationCode).toBe('RT-1234')
    expect(service['updateStatus']).toHaveBeenCalledWith('r1', 't1', 'reservada')
  })

  it('clearError limpia el error', async () => {
    service['create'].mockReturnValue(throwError(() => ({})))
    await store.create('r1', { number: 1, description: '', capacity: 2 })
    store.clearError()
    expect(store.error()).toBeNull()
  })
})
