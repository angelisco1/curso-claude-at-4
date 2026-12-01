import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { SqliteTableRepository } from './table.repository.js'
import { Database } from '@config/database.js'
import type { Table } from '@models/table.model.js'

function buildTable(overrides: Partial<Table> = {}): Table {
    const now = new Date().toISOString()
    return {
        id: 't1',
        restaurantId: 'r1',
        number: 1,
        description: 'Junto a la ventana',
        capacity: 4,
        status: 'libre',
        reservationCode: null,
        createdAt: now,
        updatedAt: now,
        ...overrides
    }
}

describe('SqliteTableRepository (Integration)', () => {
    let db: Database
    let repo: SqliteTableRepository

    beforeAll(async () => {
        process.env.NODE_ENV = 'test'
        db = new Database()
        await db.initialize()
        repo = new SqliteTableRepository(db)

        const now = new Date().toISOString()
        for (const id of ['r1', 'r2']) {
            await db.run(
                'INSERT INTO restaurants (id, name, address, email, phone, owner_first_name, owner_last_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [id, `Restaurante ${id}`, 'Calle Mayor 10', `${id}@resttek.com`, '+34 612345678', 'Carlos', 'García', now, now]
            )
        }
    })

    afterAll(async () => {
        await db.close()
    })

    describe('CRUD básico', () => {
        it('guarda una mesa y la recupera por id', async () => {
            await repo.save(buildTable())

            const found = await repo.findById('t1')
            expect(found).toEqual(buildTable({ createdAt: found!.createdAt, updatedAt: found!.updatedAt }))
            expect(found?.reservationCode).toBeNull()
        })

        it('recupera el código de reserva cuando tiene valor', async () => {
            await repo.save(buildTable({ id: 't-res', number: 9, status: 'reservada', reservationCode: 'RT-1234' }))

            const found = await repo.findById('t-res')
            expect(found?.status).toBe('reservada')
            expect(found?.reservationCode).toBe('RT-1234')
        })

        it('devuelve null si la mesa no existe', async () => {
            expect(await repo.findById('no-existe')).toBeNull()
        })

        it('lista solo las mesas del restaurante ordenadas por número', async () => {
            await repo.save(buildTable({ id: 't3', number: 3 }))
            await repo.save(buildTable({ id: 't2', number: 2 }))
            await repo.save(buildTable({ id: 'otro', restaurantId: 'r2', number: 1 }))

            const tables = await repo.findByRestaurantId('r1')
            expect(tables.map(t => t.number)).toEqual([1, 2, 3, 9])
            expect(tables.every(t => t.restaurantId === 'r1')).toBe(true)
        })

        it('actualiza una mesa existente', async () => {
            await repo.save(buildTable({ number: 10, description: 'Terraza', capacity: 6, status: 'reservada', reservationCode: 'RT-0001' }))

            const found = await repo.findById('t1')
            expect(found?.number).toBe(10)
            expect(found?.description).toBe('Terraza')
            expect(found?.capacity).toBe(6)
            expect(found?.status).toBe('reservada')
            expect(found?.reservationCode).toBe('RT-0001')
        })

        it('falla al guardar dos mesas con el mismo número en el mismo restaurante', async () => {
            await expect(repo.save(buildTable({ id: 'dup', number: 2 }))).rejects.toThrow()
        })

        it('elimina una mesa', async () => {
            await repo.delete('t3')
            expect(await repo.findById('t3')).toBeNull()
        })
    })

    describe('reservas y ocupación atómica', () => {
        beforeAll(async () => {
            await repo.save(buildTable({ id: 'res-a', number: 20, status: 'reservada', reservationCode: 'RT-4821' }))
            await repo.save(buildTable({ id: 'res-b', restaurantId: 'r2', number: 20, status: 'reservada', reservationCode: 'RT-7777' }))
            await repo.save(buildTable({ id: 'libre-a', number: 21, status: 'libre', reservationCode: null }))
            await repo.save(buildTable({ id: 'ocupada-con-codigo', number: 22, status: 'ocupada', reservationCode: 'RT-5555' }))
        })

        it('encuentra la mesa reservada por código sin distinguir mayúsculas', async () => {
            const found = await repo.findByReservationCode('r1', 'rt-4821')
            expect(found?.id).toBe('res-a')
        })

        it('devuelve null si el código es de otro restaurante', async () => {
            expect(await repo.findByReservationCode('r1', 'RT-7777')).toBeNull()
        })

        it('devuelve null si el código no existe', async () => {
            expect(await repo.findByReservationCode('r1', 'RT-0000')).toBeNull()
        })

        it('devuelve null si la mesa con ese código no está reservada', async () => {
            expect(await repo.findByReservationCode('r1', 'RT-5555')).toBeNull()
        })

        it('ocupa una mesa libre una sola vez', async () => {
            const now = new Date().toISOString()
            expect(await repo.occupyIfStatus('libre-a', 'libre', now)).toBe(true)

            const found = await repo.findById('libre-a')
            expect(found?.status).toBe('ocupada')
            expect(found?.updatedAt).toBe(now)

            expect(await repo.occupyIfStatus('libre-a', 'libre', now)).toBe(false)
        })

        it('no ocupa si la mesa no está en el estado esperado', async () => {
            expect(await repo.occupyIfStatus('res-a', 'libre', new Date().toISOString())).toBe(false)
            const found = await repo.findById('res-a')
            expect(found?.status).toBe('reservada')
            expect(found?.reservationCode).toBe('RT-4821')
        })

        it('ocupa una mesa reservada y borra su código', async () => {
            expect(await repo.occupyIfStatus('res-a', 'reservada', new Date().toISOString())).toBe(true)
            const found = await repo.findById('res-a')
            expect(found?.status).toBe('ocupada')
            expect(found?.reservationCode).toBeNull()

            expect(await repo.occupyIfStatus('res-a', 'reservada', new Date().toISOString())).toBe(false)
        })
    })
})
