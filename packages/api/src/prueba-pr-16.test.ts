import { describe, it, expect } from 'vitest'

describe('prueba de bloqueo de PR (issue #16)', () => {
  it('este test falla a propósito', () => {
    expect(1).toBe(2)
  })
})
