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
})
