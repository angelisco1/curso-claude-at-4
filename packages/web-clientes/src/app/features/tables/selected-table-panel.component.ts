import { Component, computed, input, output } from '@angular/core'

export interface SelectedTableInfo {
  number: number
  capacity: number
  origin: string
}

@Component({
  selector: 'app-selected-table-panel',
  standalone: true,
  template: `
    <h2>Tu mesa</h2>
    @if (table(); as t) {
      <div class="selected">
        <div class="head">
          <span class="badge-num" aria-hidden="true">M{{ t.number }}</span>
          <div class="head-text">
            <strong>Mesa M{{ t.number }}</strong>
            <span class="muted">{{ capacityLabel() }}</span>
          </div>
        </div>
        <dl>
          <div><dt>Capacidad</dt><dd>{{ capacityLabel() }}</dd></div>
          <div><dt>Origen</dt><dd>{{ t.origin }}</dd></div>
        </dl>
        <button type="button" class="primary" [disabled]="busy()" (click)="continue.emit()">Continuar a la carta</button>
        <button type="button" class="secondary" [disabled]="busy()" (click)="clear.emit()">Cambiar de mesa</button>
      </div>
    } @else {
      <div class="selected">
        <div class="empty">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="1.5"></rect><path d="M7 15v4M17 15v4M8 5h8"></path></svg>
          <span>{{ emptyHint() }}</span>
        </div>
        <button type="button" class="primary" disabled>Continuar a la carta</button>
      </div>
    }
  `,
  styles: [`
    :host { flex: 1 1 300px; max-width: 360px; min-width: 0; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 16px; box-sizing: border-box; }
    h2 { margin: 0; font-size: 16px; font-weight: 600; }
    .selected { display: flex; flex-direction: column; gap: 12px; }
    .head { display: flex; align-items: center; gap: 14px; }
    .badge-num { width: 56px; height: 56px; border-radius: 12px; background: #3ec15c; color: #0b0c10; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; }
    .head-text { display: flex; flex-direction: column; gap: 2px; }
    .head-text strong { font-size: 15px; }
    .muted { color: var(--text-secondary); }
    dl { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 12px 0; border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); }
    dt { font-size: 12px; color: var(--text-secondary); }
    dd { margin: 0; font-weight: 500; }
    .empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 20px 12px; border: 1px dashed #3a3d47; border-radius: 10px; text-align: center; color: var(--text-secondary); }
    button { font-family: inherit; border-radius: 8px; cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--green-light); outline-offset: 2px; }
    .primary { height: 46px; border: none; background: #3ec15c; color: #0b0c10; font-size: 14px; font-weight: 600; }
    .primary:disabled { background: #23252d; color: #7d818c; cursor: not-allowed; }
    .secondary { height: 40px; border: 1px solid #2e3039; background: transparent; color: #c4c7cf; font-size: 13px; }
    .secondary:disabled { cursor: not-allowed; opacity: 0.6; }
    @media (max-width: 700px) { :host { max-width: none; } }
  `]
})
export class SelectedTablePanelComponent {
  readonly table = input<SelectedTableInfo | null>(null)
  readonly emptyHint = input<string>('')
  readonly busy = input<boolean>(false)
  readonly continue = output<void>()
  readonly clear = output<void>()

  readonly capacityLabel = computed(() => {
    const capacity = this.table()?.capacity ?? 0
    return `Hasta ${capacity} ${capacity === 1 ? 'persona' : 'personas'}`
  })
}
