import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { OrderStore } from './order.store';

describe('OrderStore', () => {
  it('se puede instanciar y empieza vacío', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const store = TestBed.inject(OrderStore);
    expect(store.orders()).toEqual([]);
  });
});
