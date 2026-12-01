import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TableStore } from './table.store';
import { TableService } from '../services/table.service';
import { Table } from '../models/table.model';

const mesa = (over: Partial<Table> = {}): Table => ({
  id: 't1', restaurantId: 'r1', number: 1, description: '', capacity: 4,
  status: 'libre', reservationCode: null, createdAt: '', updatedAt: '', ...over,
});

describe('TableStore', () => {
  let store: TableStore;
  let service: { getAll: ReturnType<typeof vi.fn>; updateStatus: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.useFakeTimers();
    service = { getAll: vi.fn().mockReturnValue(of([mesa()])), updateStatus: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: TableService, useValue: service }] });
    store = TestBed.inject(TableStore);
  });

  afterEach(() => {
    store.stopPolling();
    vi.useRealTimers();
  });

  it('loadTables rellena la señal', async () => {
    await store.loadTables('r1');
    expect(service.getAll).toHaveBeenCalledWith('r1');
    expect(store.tables()).toEqual([mesa()]);
    expect(store.loading()).toBe(false);
  });

  it('updateStatus actualiza la mesa local con el código devuelto', async () => {
    await store.loadTables('r1');
    service.updateStatus.mockReturnValue(of(mesa({ status: 'reservada', reservationCode: 'RT-1234' })));
    await store.updateStatus('r1', 't1', 'reservada');
    expect(service.updateStatus).toHaveBeenCalledWith('r1', 't1', 'reservada');
    expect(store.tables()[0].status).toBe('reservada');
    expect(store.tables()[0].reservationCode).toBe('RT-1234');
  });

  it('startPolling recarga cada 30 s y stopPolling lo detiene', async () => {
    store.startPolling('r1');
    expect(service.getAll).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30000);
    expect(service.getAll).toHaveBeenCalledTimes(2);
    store.stopPolling();
    await vi.advanceTimersByTimeAsync(60000);
    expect(service.getAll).toHaveBeenCalledTimes(2);
  });

  it('startPolling dos veces no acumula intervalos', async () => {
    store.startPolling('r1');
    store.startPolling('r1');
    service.getAll.mockClear();
    await vi.advanceTimersByTimeAsync(30000);
    expect(service.getAll).toHaveBeenCalledTimes(1);
  });

  it('los fallos rellenan error (usa message del cuerpo o error)', async () => {
    service.getAll.mockReturnValue(throwError(() => ({ error: { message: 'Sin permiso' } })));
    await store.loadTables('r1');
    expect(store.error()).toBe('Sin permiso');
    service.getAll.mockReturnValue(throwError(() => ({ error: { error: 'Forbidden' } })));
    await store.loadTables('r1');
    expect(store.error()).toBe('Forbidden');
    service.updateStatus.mockReturnValue(throwError(() => ({ error: { message: 'Estado inválido' } })));
    await store.updateStatus('r1', 't1', 'libre');
    expect(store.error()).toBe('Estado inválido');
  });
});
