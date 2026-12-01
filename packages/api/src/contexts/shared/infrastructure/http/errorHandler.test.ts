import { describe, it, expect, vi } from 'vitest'
import type { Request, Response, NextFunction } from 'express'
import { errorHandler } from './errorHandler.js'
import {
    TableNotFoundError,
    TableNotAvailableError,
    InvalidTableCapacityError,
    InvalidTableNumberError,
    DuplicatedTableNumberError,
    TableInUseError,
    InvalidReservationCodeError,
    InvalidOrderTableError,
    InvalidPeopleCountError
} from '@errors/DomainErrors.js'

function run(error: unknown) {
    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
    } as unknown as Response
    errorHandler(error, {} as Request, res, (() => {}) as NextFunction)
    return res as unknown as { status: ReturnType<typeof vi.fn>, json: ReturnType<typeof vi.fn> }
}

describe('errorHandler con errores de mesas', () => {
    it('responde 404 a TableNotFoundError', () => {
        const res = run(new TableNotFoundError())
        expect(res.status).toHaveBeenCalledWith(404)
        expect(res.json).toHaveBeenCalledWith({ error: 'TableNotFoundError', message: expect.any(String) })
    })

    it.each([
        ['TableNotAvailableError', new TableNotAvailableError()],
        ['InvalidTableCapacityError', new InvalidTableCapacityError()],
        ['InvalidTableNumberError', new InvalidTableNumberError()],
        ['DuplicatedTableNumberError', new DuplicatedTableNumberError()],
        ['TableInUseError', new TableInUseError()],
        ['InvalidReservationCodeError', new InvalidReservationCodeError()],
        ['InvalidOrderTableError', new InvalidOrderTableError()],
        ['InvalidPeopleCountError', new InvalidPeopleCountError()]
    ])('responde 400 a %s con el nombre de la clase', (name, error) => {
        const res = run(error)
        expect(res.status).toHaveBeenCalledWith(400)
        const body = res.json.mock.calls[0]![0]
        expect(body.error).toBe(name)
        expect(body.message.length).toBeGreaterThan(0)
    })
})
