import { Component, input } from '@angular/core'

const STEPS = ['Restaurante', 'Mesa', 'Carta']

@Component({
  selector: 'app-booking-steps',
  standalone: true,
  template: `
    <ol aria-label="Pasos del pedido">
      @for (name of steps; track name; let i = $index) {
        @if (i > 0) {
          <li class="separator" aria-hidden="true"></li>
        }
        <li
          class="step"
          [class.done]="i + 1 < current()"
          [class.current]="i + 1 === current()"
          [attr.aria-current]="i + 1 === current() ? 'step' : null">
          <span class="marker">
            @if (i + 1 < current()) {
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>
            } @else {
              {{ i + 1 }}
            }
          </span>
          <span class="step-name">{{ name }}</span>
          @if (i + 1 < current()) {
            <span class="sr-only"> (completado)</span>
          }
        </li>
      }
    </ol>
  `,
  styles: [`
    ol { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 10px; font-size: 13px; flex-wrap: wrap; }
    .step { display: flex; align-items: center; gap: 8px; color: var(--text-secondary); }
    .step.current { color: var(--text-primary); font-weight: 600; }
    .marker { width: 22px; height: 22px; border-radius: 50%; border: 1px solid #3a3d47; display: flex; align-items: center; justify-content: center; font-size: 12px; box-sizing: border-box; }
    .done .marker { background: #1f3a29; color: #4ade80; border-color: #1f3a29; }
    .current .marker { background: #3ec15c; color: #0b0c10; border-color: #3ec15c; }
    .separator { width: 24px; height: 1px; background: #2e3039; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  `]
})
export class BookingStepsComponent {
  readonly current = input<number>(2)
  protected readonly steps = STEPS
}
