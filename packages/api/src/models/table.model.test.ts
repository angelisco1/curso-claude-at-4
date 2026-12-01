import { describe, it, expect } from 'vitest'
import { normalizeTableStatus } from './table.model.js'
import { InvalidTableStatusError } from '@errors/DomainErrors.js'

describe('normalizeTableStatus', () => {
    it.each(['libre', 'ocupada', 'reservada'])('acepta el estado %s', (status) => {
        expect(normalizeTableStatus(status)).toBe(status)
    })

    it('normaliza mayúsculas y espacios', () => {
        expect(normalizeTableStatus('  Reservada ')).toBe('reservada')
        expect(normalizeTableStatus('LIBRE')).toBe('libre')
    })

    it('lanza InvalidTableStatusError con un estado desconocido', () => {
        expect(() => normalizeTableStatus('rota')).toThrow(InvalidTableStatusError)
    })

    it('lanza InvalidTableStatusError con un estado vacío o ausente', () => {
        expect(() => normalizeTableStatus('')).toThrow(InvalidTableStatusError)
        expect(() => normalizeTableStatus(undefined as unknown as string)).toThrow(InvalidTableStatusError)
    })
})
