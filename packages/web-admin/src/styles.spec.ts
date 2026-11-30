import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8')
const formCss = readFileSync(
  resolve(process.cwd(), 'src/app/features/dishes/pages/dish-form/dish-form.component.css'), 'utf8'
)

function tokens(): Record<string, string> {
  const root = /:root\s*{([^}]*)}/.exec(css)![1]
  const result: Record<string, string> = {}
  for (const m of root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) result[m[1]] = m[2].trim()
  return result
}

function rule(selector: string, source = css): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`(^|\\n)${escaped}\\s*{([^}]*)}`).exec(source)
  return match ? match[2] : ''
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16)
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('foco visible (2.4.7, 2.4.11, 2.4.13)', () => {
  const focusRule = /(^|\n)((?:[\w.-]+,\s*)*[\w.-]+:focus-visible(?:,\s*[\w.-]+:focus-visible)*)\s*{([^}]*)}/.exec(css)

  it('define un :focus-visible común para a, button, input, select y textarea', () => {
    expect(focusRule).not.toBeNull()
    for (const el of ['a', 'button', 'input', 'select', 'textarea']) {
      expect(focusRule![2]).toContain(`${el}:focus-visible`)
    }
  })

  it('usa contorno sólido de ≥ 2px con offset positivo y color --focus-ring', () => {
    const body = focusRule![3]
    const width = /outline:\s*(\d+)px\s+solid\s+var\(--focus-ring\)/.exec(body)
    expect(width, 'outline').not.toBeNull()
    expect(Number(width![1])).toBeGreaterThanOrEqual(2)
    const offset = /outline-offset:\s*(\d+)px/.exec(body)
    expect(Number(offset?.[1])).toBeGreaterThan(0)
  })

  it('--focus-ring contrasta ≥ 3:1 con los fondos', () => {
    const t = tokens()
    for (const bg of ['--bg-primary', '--bg-secondary', '--bg-card', '--bg-input']) {
      expect(contrast(t['--focus-ring'], t[bg]), bg).toBeGreaterThanOrEqual(3)
    }
  })

  it('ningún elemento interactivo queda con outline: none', () => {
    expect(rule('button')).not.toMatch(/outline:\s*none/)
    expect(rule('.form-control:focus')).not.toMatch(/outline:\s*none/)
  })
})

function blend(fg: string, alpha: number, bg: string): string {
  const f = parseInt(fg.replace('#', ''), 16)
  const b = parseInt(bg.replace('#', ''), 16)
  const mix = (shift: number) => Math.round(((f >> shift) & 255) * alpha + ((b >> shift) & 255) * (1 - alpha))
  return '#' + ((mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).padStart(6, '0')
}

describe('contraste y tamaño de objetivos (1.4.3, 1.4.11, 2.5.8)', () => {
  const t = tokens()

  it.each([
    ['--text-primary', '--bg-card'],
    ['--text-secondary', '--bg-card'],
    ['--text-secondary', '--bg-input'],
    ['--text-muted', '--bg-card'],
    ['--text-muted', '--bg-input'],
    ['--error-text', '--bg-card']
  ])('texto %s sobre %s ≥ 4.5:1', (fg, bg) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it('el texto de error sobre el fondo de la alerta ≥ 4.5:1', () => {
    const alertBg = blend(t['--red'], 0.15, t['--bg-card'])
    expect(contrast(t['--error-text'], alertBg)).toBeGreaterThanOrEqual(4.5)
  })

  it('el borde de los controles contrasta ≥ 3:1 con el fondo del control y de la tarjeta', () => {
    expect(contrast(t['--border-control'], t['--bg-input'])).toBeGreaterThanOrEqual(3)
    expect(contrast(t['--border-control'], t['--bg-card'])).toBeGreaterThanOrEqual(3)
    expect(rule('.form-control')).toMatch(/border:\s*1px solid var\(--border-control\)/)
  })

  it('.chip-remove y .btn-sm miden al menos 24×24 px', () => {
    for (const body of [rule('.chip-remove', formCss), rule('.btn-sm')]) {
      expect(Number(/min-width:\s*(\d+)px/.exec(body)?.[1])).toBeGreaterThanOrEqual(24)
      expect(Number(/min-height:\s*(\d+)px/.exec(body)?.[1])).toBeGreaterThanOrEqual(24)
    }
  })
})
