import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuthStore } from '@resttek/web-shared';
import { MesasComponent } from './mesas.component';
import { TableStore } from '../../store/table.store';
import { Table } from '../../models/table.model';

const mesa = (over: Partial<Table>): Table => ({
  id: 't1', restaurantId: 'r1', number: 1, description: 'Ventana', capacity: 4,
  status: 'libre', reservationCode: null, createdAt: '', updatedAt: '', ...over,
});

describe('MesasComponent', () => {
  let fixture: ComponentFixture<MesasComponent>;
  let tables: ReturnType<typeof signal<Table[]>>;
  let tableStore: any;

  beforeEach(() => {
    tables = signal<Table[]>([
      mesa({ id: 't1', number: 1 }),
      mesa({ id: 't2', number: 2, description: 'Terraza', capacity: 2, status: 'reservada', reservationCode: 'RT-4821' }),
      mesa({ id: 't3', number: 3, status: 'ocupada' }),
    ]);
    tableStore = {
      tables, loading: signal(false), error: signal<string | null>(null),
      startPolling: vi.fn(), stopPolling: vi.fn(), updateStatus: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: TableStore, useValue: tableStore },
        { provide: AuthStore, useValue: { user: signal({ restaurantId: 'r1' }) } },
      ],
    });
    fixture = TestBed.createComponent(MesasComponent);
    fixture.detectChanges();
  });

  const el = () => fixture.nativeElement as HTMLElement;

  it('arranca el polling con el restaurantId y lo detiene al destruirse', () => {
    expect(tableStore.startPolling).toHaveBeenCalledWith('r1');
    fixture.destroy();
    expect(tableStore.stopPolling).toHaveBeenCalled();
  });

  it('muestra una tarjeta por mesa con número, descripción, capacidad y estado', () => {
    const cards = el().querySelectorAll('.table-card');
    expect(cards.length).toBe(3);
    expect(cards[0].textContent).toContain('Mesa 1');
    expect(cards[0].textContent).toContain('Ventana');
    expect(cards[0].textContent).toContain('4');
    expect(cards[0].querySelector('.badge-libre')).toBeTruthy();
    expect(cards[2].querySelector('.badge-ocupada')).toBeTruthy();
  });

  it('muestra el código solo en las reservadas', () => {
    const cards = el().querySelectorAll('.table-card');
    expect(cards[1].textContent).toContain('RT-4821');
    expect(cards[0].textContent).not.toContain('RT-');
  });

  it('cambia el estado con el selector, también para liberar', () => {
    const select = el().querySelectorAll('.table-card')[2].querySelector('select') as HTMLSelectElement;
    expect(Array.from(select.options).map(o => o.value)).toEqual(['libre', 'ocupada', 'reservada']);
    select.value = 'libre';
    select.dispatchEvent(new Event('change'));
    expect(tableStore.updateStatus).toHaveBeenCalledWith('r1', 't3', 'libre');
  });

  it('muestra el error del store', () => {
    tableStore.error.set('Sin permiso');
    fixture.detectChanges();
    expect(el().querySelector('.alert-error')?.textContent).toContain('Sin permiso');
  });
});
