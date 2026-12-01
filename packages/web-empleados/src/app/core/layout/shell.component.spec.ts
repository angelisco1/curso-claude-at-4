import { TestBed } from '@angular/core/testing';
import { signal, importProvidersFrom } from '@angular/core';
import { LucideAngularModule, Flame, Beer, Armchair, LayoutGrid, LogOut } from 'lucide-angular';
import { provideRouter } from '@angular/router';
import { AuthService, AuthStore } from '@resttek/web-shared';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  const role = signal<string | null>(null);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ Flame, Beer, Armchair, LayoutGrid, LogOut })),
        { provide: AuthService, useValue: { logout: vi.fn() } },
        {
          provide: AuthStore,
          useValue: { userRole: role, user: signal({ restaurantId: 'r1', firstName: 'A', lastName: 'B' }) },
        },
      ],
    });
  });

  const links = (r: string) => {
    role.set(r);
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a')).map(a => a.textContent?.trim());
  };

  it('camarero y manager ven el enlace Mesas', () => {
    expect(links('camarero')).toContain('Mesas');
    expect(links('manager')).toContain('Mesas');
  });

  it('el cocinero no ve el enlace Mesas', () => {
    expect(links('cocinero')).not.toContain('Mesas');
  });
});
