import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import { dbConfig } from '@config/database.js'
import { BcryptAuthService } from '@employee/infrastructure/BcryptAuthService.js'

const cliente = `Bearer ${new BcryptAuthService().generateToken({ id: 'client-1', role: 'cliente', restaurantId: null })}`

async function insertTable(id: string, restaurantId: string, number: number, status: string) {
    const now = new Date().toISOString()
    await dbConfig.run(
        'INSERT INTO tables (id, restaurant_id, number, description, capacity, status, reservation_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, restaurantId, number, '', 4, status, null, now, now]
    )
}

const orderBody = (tableId?: string | null) => ({
    restaurantId: 'r1',
    ...(tableId !== undefined ? { tableId } : {}),
    items: [{ dishId: 'dish-1', quantity: 1, notes: null }]
})

beforeAll(async () => {
    await dbConfig.initialize()
    const now = new Date().toISOString()
    for (const id of ['r1', 'r2']) {
        await dbConfig.run(
            'INSERT INTO restaurants (id, name, address, email, phone, owner_first_name, owner_last_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, `Restaurante ${id}`, 'Calle Mayor 10', `${id}@resttek.com`, '+34 612345678', 'Carlos', 'García', now, now]
        )
    }
    await dbConfig.run(
        'INSERT INTO dishes (id, name, description, price, category, available, restaurant_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['dish-1', 'Paella', '', 12.5, 'principal', 1, 'r1', now, now]
    )
    await insertTable('ocupada', 'r1', 1, 'ocupada')
    await insertTable('libre', 'r1', 2, 'libre')
    await insertTable('otro-restaurante', 'r2', 1, 'ocupada')
})

afterAll(async () => {
    await dbConfig.close()
})

describe('POST /api/v1/orders con mesa', () => {
    it('con una mesa ocupada del restaurante responde 201', async () => {
        const res = await request(app).post('/api/v1/orders').set('Authorization', cliente).send(orderBody('ocupada'))
        expect(res.status).toBe(201)
        expect(res.body).toMatchObject({ restaurantId: 'r1', tableId: 'ocupada', clientId: 'client-1' })
    })

    it('sin tableId responde 201', async () => {
        const res = await request(app).post('/api/v1/orders').set('Authorization', cliente).send(orderBody())
        expect(res.status).toBe(201)
        expect(res.body.tableId).toBeNull()
    })

    it.each(['no-existe', 'otro-restaurante', 'libre'])('con la mesa %s responde 400 InvalidOrderTableError', async (tableId) => {
        const res = await request(app).post('/api/v1/orders').set('Authorization', cliente).send(orderBody(tableId))
        expect(res.status).toBe(400)
        expect(res.body).toEqual({ error: 'InvalidOrderTableError', message: expect.any(String) })
    })

    it('sin token responde 401', async () => {
        const res = await request(app).post('/api/v1/orders').send(orderBody('ocupada'))
        expect(res.status).toBe(401)
    })
})
