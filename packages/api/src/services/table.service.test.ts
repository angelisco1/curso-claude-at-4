import { describe, it, expect, beforeEach } from 'vitest'
import { TableService } from './table.service.js'
import { MockTableRepository } from '@repositories/mocks/MockTableRepository.js'
import {
    InvalidTableNumberError,
    InvalidTableCapacityError,
    DuplicatedTableNumberError,
    RestaurantIdRequiredError,
    TableNotFoundError,
    TableInUseError,
    InvalidTableStatusError,
    TableNotAvailableError,
    InvalidPeopleCountError,
    InvalidReservationCodeError
} from '@errors/DomainErrors.js'

describe('TableService', () => {
    let repo: MockTableRepository
    let service: TableService

    beforeEach(() => {
        repo = new MockTableRepository()
        service = new TableService(repo)
    })

    describe('create', () => {
        it('crea una mesa libre, sin código y con fechas', async () => {
            const table = await service.create({ restaurantId: 'r1', number: 5, description: 'Terraza', capacity: 4 })

            expect(table.id).toBeTruthy()
            expect(table).toMatchObject({ restaurantId: 'r1', number: 5, description: 'Terraza', capacity: 4, status: 'libre', reservationCode: null })
            expect(table.createdAt).toBeTruthy()
            expect(table.updatedAt).toBe(table.createdAt)
            expect(await repo.findById(table.id)).toEqual(table)
        })

        it('usa una descripción vacía si no se indica', async () => {
            const table = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            expect(table.description).toBe('')
        })

        it.each([0, -1, 1.5, '3', null, undefined])('lanza InvalidTableNumberError con número %s', async (number) => {
            await expect(service.create({ restaurantId: 'r1', number: number as any, capacity: 2 }))
                .rejects.toThrow(InvalidTableNumberError)
        })

        it.each([0, -2, 2.5, '4', null, undefined])('lanza InvalidTableCapacityError con capacidad %s', async (capacity) => {
            await expect(service.create({ restaurantId: 'r1', number: 1, capacity: capacity as any }))
                .rejects.toThrow(InvalidTableCapacityError)
        })

        it('lanza DuplicatedTableNumberError si el número ya existe en el restaurante', async () => {
            await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.create({ restaurantId: 'r1', number: 1, capacity: 4 }))
                .rejects.toThrow(DuplicatedTableNumberError)
        })

        it('permite el mismo número en otro restaurante', async () => {
            await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.create({ restaurantId: 'r2', number: 1, capacity: 2 })).resolves.toBeTruthy()
        })

        it('lanza RestaurantIdRequiredError sin restaurante', async () => {
            await expect(service.create({ restaurantId: '', number: 1, capacity: 2 }))
                .rejects.toThrow(RestaurantIdRequiredError)
        })
    })

    describe('update', () => {
        it('cambia número, descripción y capacidad sin tocar estado ni código', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await repo.save({ ...created, status: 'reservada', reservationCode: 'RT-1111' })

            const updated = await service.update('r1', created.id, { number: 7, description: 'Barra', capacity: 3 })

            expect(updated).toMatchObject({ id: created.id, number: 7, description: 'Barra', capacity: 3, status: 'reservada', reservationCode: 'RT-1111', createdAt: created.createdAt })
            expect(await repo.findById(created.id)).toEqual(updated)
        })

        it('permite conservar el propio número', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.update('r1', created.id, { number: 1, capacity: 6 })).resolves.toMatchObject({ capacity: 6 })
        })

        it('lanza DuplicatedTableNumberError si el número es de otra mesa', async () => {
            await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            const other = await service.create({ restaurantId: 'r1', number: 2, capacity: 2 })
            await expect(service.update('r1', other.id, { number: 1, capacity: 2 })).rejects.toThrow(DuplicatedTableNumberError)
        })

        it('valida número y capacidad', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.update('r1', created.id, { number: 0, capacity: 2 })).rejects.toThrow(InvalidTableNumberError)
            await expect(service.update('r1', created.id, { number: 1, capacity: 0 })).rejects.toThrow(InvalidTableCapacityError)
        })

        it('lanza TableNotFoundError si no existe o es de otro restaurante', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.update('r1', 'no-existe', { number: 1, capacity: 2 })).rejects.toThrow(TableNotFoundError)
            await expect(service.update('r2', created.id, { number: 1, capacity: 2 })).rejects.toThrow(TableNotFoundError)
        })
    })

    describe('delete', () => {
        it('borra una mesa libre o reservada', async () => {
            const libre = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            const reservada = await service.create({ restaurantId: 'r1', number: 2, capacity: 2 })
            await repo.save({ ...reservada, status: 'reservada', reservationCode: 'RT-2222' })

            await service.delete('r1', libre.id)
            await service.delete('r1', reservada.id)

            expect(await repo.findById(libre.id)).toBeNull()
            expect(await repo.findById(reservada.id)).toBeNull()
        })

        it('lanza TableInUseError si la mesa está ocupada', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await repo.save({ ...created, status: 'ocupada' })
            await expect(service.delete('r1', created.id)).rejects.toThrow(TableInUseError)
            expect(await repo.findById(created.id)).not.toBeNull()
        })

        it('lanza TableNotFoundError si no existe o es de otro restaurante', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.delete('r1', 'no-existe')).rejects.toThrow(TableNotFoundError)
            await expect(service.delete('r2', created.id)).rejects.toThrow(TableNotFoundError)
        })
    })

    describe('consultas', () => {
        it('findById devuelve la mesa del restaurante y null si es de otro', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            expect(await service.findById('r1', created.id)).toEqual(created)
            expect(await service.findById('r2', created.id)).toBeNull()
            expect(await service.findById('r1', 'no-existe')).toBeNull()
        })

        it('findByRestaurantId devuelve las mesas ordenadas por número', async () => {
            await service.create({ restaurantId: 'r1', number: 3, capacity: 2 })
            await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await service.create({ restaurantId: 'r2', number: 2, capacity: 2 })

            const tables = await service.findByRestaurantId('r1')
            expect(tables.map(t => t.number)).toEqual([1, 3])
        })
    })

    describe('updateStatus', () => {
        it('cambia el estado normalizado y actualiza updatedAt', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await repo.save({ ...created, updatedAt: '2000-01-01T00:00:00.000Z' })

            const updated = await service.updateStatus('r1', created.id, ' Ocupada ')

            expect(updated.status).toBe('ocupada')
            expect(updated.updatedAt).not.toBe('2000-01-01T00:00:00.000Z')
            expect(await repo.findById(created.id)).toEqual(updated)
        })

        it.each(['rota', '', undefined])('lanza InvalidTableStatusError con %s', async (status) => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.updateStatus('r1', created.id, status as any)).rejects.toThrow(InvalidTableStatusError)
        })

        it('lanza TableNotFoundError si no existe o es de otro restaurante', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.updateStatus('r1', 'no-existe', 'libre')).rejects.toThrow(TableNotFoundError)
            await expect(service.updateStatus('r2', created.id, 'libre')).rejects.toThrow(TableNotFoundError)
        })

        it('genera un código RT-#### al pasar a reservada', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            const updated = await service.updateStatus('r1', created.id, 'reservada')
            expect(updated.reservationCode).toMatch(/^RT-\d{4}$/)
        })

        it('reintenta si el código ya lo usa otra mesa reservada del restaurante', async () => {
            const codes = ['RT-1111', 'RT-1111', 'RT-2222']
            service = new TableService(repo, () => codes.shift()!)
            const a = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            const b = await service.create({ restaurantId: 'r1', number: 2, capacity: 2 })

            expect((await service.updateStatus('r1', a.id, 'reservada')).reservationCode).toBe('RT-1111')
            expect((await service.updateStatus('r1', b.id, 'reservada')).reservationCode).toBe('RT-2222')
        })

        it('borra el código al salir de reservada', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await service.updateStatus('r1', created.id, 'reservada')
            const updated = await service.updateStatus('r1', created.id, 'libre')
            expect(updated.reservationCode).toBeNull()
        })

        it('conserva el código al repetir reservada', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            const first = await service.updateStatus('r1', created.id, 'reservada')
            const second = await service.updateStatus('r1', created.id, 'reservada')
            expect(second.reservationCode).toBe(first.reservationCode)
        })

        it('permite repetir el estado actual', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await expect(service.updateStatus('r1', created.id, 'libre')).resolves.toMatchObject({ status: 'libre' })
        })
    })

    describe('findPublicByRestaurant', () => {
        it('devuelve todas las mesas ordenadas por número sin código ni fechas', async () => {
            const b = await service.create({ restaurantId: 'r1', number: 2, description: 'Ventana', capacity: 4 })
            await service.create({ restaurantId: 'r1', number: 1, capacity: 2 })
            await service.create({ restaurantId: 'r2', number: 3, capacity: 2 })
            await service.updateStatus('r1', b.id, 'reservada')

            const tables = await service.findPublicByRestaurant('r1')

            expect(tables.map(t => t.number)).toEqual([1, 2])
            expect(tables[1]).toEqual({ id: b.id, number: 2, description: 'Ventana', capacity: 4, status: 'reservada' })
            expect(Object.keys(tables[0]!).sort()).toEqual(['capacity', 'description', 'id', 'number', 'status'])
        })
    })

    describe('occupy', () => {
        it('ocupa una mesa libre sin indicar personas', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 4 })
            const occupied = await service.occupy('r1', created.id)
            expect(occupied).toMatchObject({ id: created.id, status: 'ocupada', reservationCode: null })
            expect((await repo.findById(created.id))?.status).toBe('ocupada')
        })

        it('ocupa una mesa libre con un número de personas válido', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 5 })
            await expect(service.occupy('r1', created.id, 5)).resolves.toMatchObject({ status: 'ocupada' })
        })

        it.each([0, -1, 2.5, '3', 6])('lanza InvalidPeopleCountError con people %s', async (people) => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 5 })
            await expect(service.occupy('r1', created.id, people as any)).rejects.toThrow(InvalidPeopleCountError)
            expect((await repo.findById(created.id))?.status).toBe('libre')
        })

        it('lanza TableNotAvailableError si la mesa está reservada u ocupada', async () => {
            const reservada = await service.create({ restaurantId: 'r1', number: 1, capacity: 4 })
            const ocupada = await service.create({ restaurantId: 'r1', number: 2, capacity: 4 })
            await service.updateStatus('r1', reservada.id, 'reservada')
            await service.updateStatus('r1', ocupada.id, 'ocupada')

            await expect(service.occupy('r1', reservada.id)).rejects.toThrow(TableNotAvailableError)
            await expect(service.occupy('r1', ocupada.id)).rejects.toThrow(TableNotAvailableError)
        })

        it('una segunda ocupación de la misma mesa falla', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 4 })
            await service.occupy('r1', created.id)
            await expect(service.occupy('r1', created.id)).rejects.toThrow(TableNotAvailableError)
        })

        it('lanza TableNotFoundError si no existe o es de otro restaurante', async () => {
            const created = await service.create({ restaurantId: 'r1', number: 1, capacity: 4 })
            await expect(service.occupy('r1', 'no-existe')).rejects.toThrow(TableNotFoundError)
            await expect(service.occupy('r2', created.id)).rejects.toThrow(TableNotFoundError)
        })
    })

    describe('reservas', () => {
        async function reserve(restaurantId = 'r1', number = 7) {
            const created = await service.create({ restaurantId, number, description: 'Rincón', capacity: 6 })
            const reserved = await service.updateStatus(restaurantId, created.id, 'reservada')
            return reserved
        }

        it('validateReservation devuelve los datos públicos sin modificar la mesa', async () => {
            const reserved = await reserve()

            const result = await service.validateReservation('r1', reserved.reservationCode!)

            expect(result).toEqual({ id: reserved.id, number: 7, description: 'Rincón', capacity: 6 })
            const stored = await repo.findById(reserved.id)
            expect(stored?.status).toBe('reservada')
            expect(stored?.reservationCode).toBe(reserved.reservationCode)
        })

        it('validateReservation acepta minúsculas y espacios alrededor', async () => {
            const reserved = await reserve()
            const code = `  ${reserved.reservationCode!.toLowerCase()} `
            await expect(service.validateReservation('r1', code)).resolves.toMatchObject({ id: reserved.id })
        })

        it.each(['', '   ', undefined, 'RT-0000'])('validateReservation lanza InvalidReservationCodeError con %s', async (code) => {
            await reserve()
            await expect(service.validateReservation('r1', code as any)).rejects.toThrow(InvalidReservationCodeError)
        })

        it('validateReservation rechaza un código de otro restaurante', async () => {
            const reserved = await reserve('r2')
            await expect(service.validateReservation('r1', reserved.reservationCode!)).rejects.toThrow(InvalidReservationCodeError)
        })

        it('validateReservation rechaza el código si la mesa ya no está reservada', async () => {
            const reserved = await reserve()
            await repo.save({ ...reserved, status: 'ocupada' })
            await expect(service.validateReservation('r1', reserved.reservationCode!)).rejects.toThrow(InvalidReservationCodeError)
        })

        it('occupyReserved ocupa la mesa y borra el código; la segunda vez falla', async () => {
            const reserved = await reserve()
            const code = reserved.reservationCode!

            const occupied = await service.occupyReserved('r1', code.toLowerCase())

            expect(occupied).toMatchObject({ id: reserved.id, status: 'ocupada', reservationCode: null })
            await expect(service.occupyReserved('r1', code)).rejects.toThrow(InvalidReservationCodeError)
        })

        it('occupyReserved rechaza un código vacío o inexistente', async () => {
            await expect(service.occupyReserved('r1', '')).rejects.toThrow(InvalidReservationCodeError)
            await expect(service.occupyReserved('r1', 'RT-9999')).rejects.toThrow(InvalidReservationCodeError)
        })
    })
})
