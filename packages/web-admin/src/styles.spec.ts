import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8')

function tokens(): Record<string, string> {
  const root = /:root\s*{([^}]*)}/.exec(css)![1]
  const result: Record<string, string> = {}
  for (const m of root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) result[m[1]] = m[2].trim()
  return result
}

function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`(^|\\n)${escaped}\\s*{([^}]*)}`).exec(css)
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
