import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TableService } from './table.service';

describe('TableService', () => {
  let service: TableService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TableService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getAll hace GET a restaurants/:restaurantId/tables', () => {
    service.getAll('rest-1').subscribe();
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('updateStatus hace PATCH a .../tables/:id/status con { status }', () => {
    service.updateStatus('rest-1', 't1', 'reservada').subscribe();
    const req = http.expectOne('/api/v1/restaurants/rest-1/tables/t1/status');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'reservada' });
    req.flush({});
  });
});
