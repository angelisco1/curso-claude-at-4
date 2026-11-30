import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { provideZonelessChangeDetection } from '@angular/core'
import { LucideAngularModule, ChevronLeft, Plus, Trash2 } from 'lucide-angular'
import { DishFormComponent } from './dish-form.component'

async function createComponent() {
  TestBed.configureTestingModule({
    imports: [DishFormComponent, LucideAngularModule.pick({ ChevronLeft, Plus, Trash2 })],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting()
    ]
  })
  const fixture = TestBed.createComponent(DishFormComponent)
  fixture.detectChanges()
  await fixture.whenStable()
  return fixture
}

describe('DishFormComponent', () => {
  it('se instancia y muestra el título "Nuevo plato"', async () => {
    const fixture = await createComponent()
    expect(fixture.componentInstance).toBeTruthy()
    expect(fixture.nativeElement.textContent).toContain('Nuevo plato')
  })
})
