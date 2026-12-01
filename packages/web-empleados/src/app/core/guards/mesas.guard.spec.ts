import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { AuthStore } from '@resttek/web-shared';
import { mesasGuard } from './mesas.guard';

describe('mesasGuard', () => {
  const role = signal<string | null>(null);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: { userRole: role } }],
    });
  });

  const run = () => TestBed.runInInjectionContext(() => mesasGuard({} as any, {} as any));

  it('permite camarero y manager', () => {
    role.set('camarero');
    expect(run()).toBe(true);
    role.set('manager');
    expect(run()).toBe(true);
  });

  it('redirige al cocinero a su ruta por defecto', () => {
    role.set('cocinero');
    const result = run() as UrlTree;
    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/cocina');
  });
});
