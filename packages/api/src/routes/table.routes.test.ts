import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import { dbConfig } from '@config/database.js'
import { BcryptAuthService } from '@employee/infrastructure/BcryptAuthService.js'

const authService = new BcryptAuthService()

function tokenFor(role: string, restaurantId: string | null = 'r1') {
    return `Bearer ${authService.generateToken({ id: `user-${role}`, role, restaurantId })}`
}

const admin = tokenFor('admin', null)
const manager = tokenFor('manager')
const camarero = tokenFor('camarero')
const cocinero = tokenFor('cocinero')
const cliente = tokenFor('cliente', null)

const base = (restaurantId = 'r1') => `/api/v1/restaurants/${restaurantId}/tables`

let nextNumber = 1
async function createTable(body: Record<string, unknown> = {}, restaurantId = 'r1') {
    const res = await request(app)
        .post(base(restaurantId))
        .set('Authorization', admin)
        .send({ number: nextNumber++, description: 'Mesa de prueba', capacity: 4, ...body })
    expect(res.status).toBe(201)
    return res.body
}

beforeAll(async () => {
    await dbConfig.initialize()
    const now = new Date().toISOString()
    for (const id of ['r1', 'r2']) {
        await dbConfig.run(
            'INSERT INTO restaurants (id, name, address, email, phone, owner_first_name, owner_last_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, `Restaurante ${id}`, 'Calle Mayor 10', `${id}@resttek.com`, '+34 612345678', 'Carlos', 'García', now, now]
        )
    }
})

afterAll(async () => {
    await dbConfig.close()
})

describe('CRUD de mesas', () => {
    it('un admin crea, lista, obtiene, actualiza y borra una mesa', async () => {
        const created = await createTable({ number: 100, description: 'Terraza', capacity: 6 })
        expect(created).toEqual({
            id: expect.any(String),
            restaurantId: 'r1',
            number: 100,
            description: 'Terraza',
            capacity: 6,
            status: 'libre',
            reservationCode: null,
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
        })

        const list = await request(app).get(base()).set('Authorization', admin)
        expect(list.status).toBe(200)
        expect(list.body.some((t: { id: string }) => t.id === created.id)).toBe(true)

        const detail = await request(app).get(`${base()}/${created.id}`).set('Authorization', admin)
        expect(detail.status).toBe(200)
        expect(detail.body).toEqual(created)

        const updated = await request(app)
            .put(`${base()}/${created.id}`)
            .set('Authorization', admin)
            .send({ number: 101, description: 'Interior', capacity: 2 })
        expect(updated.status).toBe(200)
        expect(updated.body).toMatchObject({ id: created.id, number: 101, description: 'Interior', capacity: 2, status: 'libre' })

        const deleted = await request(app).delete(`${base()}/${created.id}`).set('Authorization', admin)
        expect(deleted.status).toBe(204)

        const gone = await request(app).get(`${base()}/${created.id}`).set('Authorization', admin)
        expect(gone.status).toBe(404)
        expect(gone.body.error).toBe('TableNotFoundError')
    })

    it('lista las mesas ordenadas por número', async () => {
        await createTable({ number: 302 }, 'r2')
        await createTable({ number: 301 }, 'r2')
        const list = await request(app).get(base('r2')).set('Authorization', admin)
        expect(list.body.map((t: { number: number }) => t.number)).toEqual([301, 302])
    })

    it('responde 400 con datos inválidos o número duplicado', async () => {
        const invalid = await request(app).post(base()).set('Authorization', admin).send({ number: 0, capacity: 2 })
        expect(invalid.status).toBe(400)
        expect(invalid.body.error).toBe('InvalidTableNumberError')

        const created = await createTable()
        const duplicated = await request(app).post(base()).set('Authorization', admin).send({ number: created.number, capacity: 2 })
        expect(duplicated.status).toBe(400)
        expect(duplicated.body.error).toBe('DuplicatedTableNumberError')
    })

    it.each([['manager', manager], ['camarero', camarero]])('un %s puede listar y obtener pero no crear, editar ni borrar', async (_role, token) => {
        const created = await createTable()

        expect((await request(app).get(base()).set('Authorization', token)).status).toBe(200)
        expect((await request(app).get(`${base()}/${created.id}`).set('Authorization', token)).status).toBe(200)
        expect((await request(app).post(base()).set('Authorization', token).send({ number: 999, capacity: 2 })).status).toBe(403)
        expect((await request(app).put(`${base()}/${created.id}`).set('Authorization', token).send({ number: 999, capacity: 2 })).status).toBe(403)
        expect((await request(app).delete(`${base()}/${created.id}`).set('Authorization', token)).status).toBe(403)
    })

    it.each([['cocinero', cocinero], ['cliente', cliente]])('un %s recibe 403 al listar y obtener', async (_role, token) => {
        const created = await createTable()
        expect((await request(app).get(base()).set('Authorization', token)).status).toBe(403)
        expect((await request(app).get(`${base()}/${created.id}`).set('Authorization', token)).status).toBe(403)
    })

    it('borrar una mesa ocupada responde 400', async () => {
        const created = await createTable()
        await dbConfig.run("UPDATE tables SET status = 'ocupada' WHERE id = ?", [created.id])

        const res = await request(app).delete(`${base()}/${created.id}`).set('Authorization', admin)
        expect(res.status).toBe(400)
        expect(res.body).toEqual({ error: 'TableInUseError', message: expect.any(String) })
    })

    it('sin token responde 401', async () => {
        expect((await request(app).get(base())).status).toBe(401)
        expect((await request(app).post(base()).send({ number: 1, capacity: 2 })).status).toBe(401)
    })

    it('un id inexistente o de otro restaurante responde 404', async () => {
        const created = await createTable()
        expect((await request(app).get(`${base()}/no-existe`).set('Authorization', admin)).status).toBe(404)
        expect((await request(app).get(`${base('r2')}/${created.id}`).set('Authorization', admin)).status).toBe(404)
        expect((await request(app).put(`${base('r2')}/${created.id}`).set('Authorization', admin).send({ number: 1, capacity: 2 })).status).toBe(404)
        expect((await request(app).delete(`${base('r2')}/${created.id}`).set('Authorization', admin)).status).toBe(404)
    })
})

describe('cambio de estado', () => {
    it.each([['admin', admin], ['manager', manager], ['camarero', camarero]])('un %s cambia el estado y recibe la mesa', async (_role, token) => {
        const created = await createTable()

        const reserved = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', token).send({ status: 'reservada' })
        expect(reserved.status).toBe(200)
        expect(reserved.body).toMatchObject({ id: created.id, status: 'reservada', reservationCode: expect.stringMatching(/^RT-\d{4}$/) })

        const same = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', token).send({ status: 'reservada' })
        expect(same.status).toBe(200)
        expect(same.body.reservationCode).toBe(reserved.body.reservationCode)

        const freed = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', token).send({ status: 'libre' })
        expect(freed.status).toBe(200)
        expect(freed.body).toMatchObject({ status: 'libre', reservationCode: null })
    })

    it.each([['cocinero', cocinero], ['cliente', cliente]])('un %s recibe 403', async (_role, token) => {
        const created = await createTable()
        const res = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', token).send({ status: 'ocupada' })
        expect(res.status).toBe(403)
    })

    it('con estado inválido o ausente responde 400 InvalidTableStatusError', async () => {
        const created = await createTable()
        const invalid = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', camarero).send({ status: 'rota' })
        expect(invalid.status).toBe(400)
        expect(invalid.body.error).toBe('InvalidTableStatusError')

        const missing = await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', camarero).send({})
        expect(missing.status).toBe(400)
        expect(missing.body.error).toBe('InvalidTableStatusError')
    })

    it('mesa inexistente o de otro restaurante responde 404', async () => {
        const created = await createTable()
        expect((await request(app).patch(`${base()}/no-existe/status`).set('Authorization', admin).send({ status: 'libre' })).status).toBe(404)
        expect((await request(app).patch(`${base('r2')}/${created.id}/status`).set('Authorization', admin).send({ status: 'libre' })).status).toBe(404)
    })
})

describe('ocupación de mesa libre', () => {
    it('un cliente ocupa una mesa libre con people válido y repetirlo responde 400', async () => {
        const created = await createTable({ capacity: 5 })

        const res = await request(app).post(`${base()}/${created.id}/occupy`).set('Authorization', cliente).send({ people: 5 })
        expect(res.status).toBe(200)
        expect(res.body).toMatchObject({ id: created.id, restaurantId: 'r1', status: 'ocupada', reservationCode: null })

        const again = await request(app).post(`${base()}/${created.id}/occupy`).set('Authorization', cliente).send({ people: 5 })
        expect(again.status).toBe(400)
        expect(again.body).toEqual({ error: 'TableNotAvailableError', message: expect.any(String) })
    })

    it('se puede ocupar sin cuerpo', async () => {
        const created = await createTable()
        const res = await request(app).post(`${base()}/${created.id}/occupy`).set('Authorization', cliente)
        expect(res.status).toBe(200)
        expect(res.body.status).toBe('ocupada')
    })

    it('una mesa reservada responde 400 TableNotAvailableError', async () => {
        const created = await createTable()
        await request(app).patch(`${base()}/${created.id}/status`).set('Authorization', admin).send({ status: 'reservada' })
        const res = await request(app).post(`${base()}/${created.id}/occupy`).set('Authorization', cliente).send({})
        expect(res.status).toBe(400)
        expect(res.body.error).toBe('TableNotAvailableError')
    })

    it('people mayor que la capacidad responde 400 InvalidPeopleCountError', async () => {
        const created = await createTable({ capacity: 2 })
        const res = await request(app).post(`${base()}/${created.id}/occupy`).set('Authorization', cliente).send({ people: 3 })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe('InvalidPeopleCountError')
    })

    it('mesa inexistente o de otro restaurante responde 404', async () => {
        const created = await createTable()
        expect((await request(app).post(`${base()}/no-existe/occupy`).set('Authorization', cliente)).status).toBe(404)
        expect((await request(app).post(`${base('r2')}/${created.id}/occupy`).set('Authorization', cliente)).status).toBe(404)
    })

    it('sin token responde 401', async () => {
        const created = await createTable()
        expect((await request(app).post(`${base()}/${created.id}/occupy`)).status).toBe(401)
        expect((await request(app).patch(`${base()}/${created.id}/status`).send({ status: 'libre' })).status).toBe(401)
    })
})

describe('reservas', () => {
    async function reserveTable(restaurantId = 'r1') {
        const created = await createTable({ description: 'Reservada', capacity: 6 }, restaurantId)
        const res = await request(app)
            .patch(`${base(restaurantId)}/${created.id}/status`)
            .set('Authorization', admin)
            .send({ status: 'reservada' })
        return res.body as { id: string, number: number, reservationCode: string }
    }

    it('validate-reservation devuelve los datos públicos y la mesa sigue reservada', async () => {
        const reserved = await reserveTable()

        const res = await request(app)
            .post(`${base()}/validate-reservation`)
            .set('Authorization', cliente)
            .send({ code: reserved.reservationCode })
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ id: reserved.id, number: reserved.number, description: 'Reservada', capacity: 6 })

        const detail = await request(app).get(`${base()}/${reserved.id}`).set('Authorization', admin)
        expect(detail.body).toMatchObject({ status: 'reservada', reservationCode: reserved.reservationCode })
    })

    it('validate-reservation acepta el código en minúsculas', async () => {
        const reserved = await reserveTable()
        const res = await request(app)
            .post(`${base()}/validate-reservation`)
            .set('Authorization', cliente)
            .send({ code: reserved.reservationCode.toLowerCase() })
        expect(res.status).toBe(200)
    })

    it('validate-reservation con código inexistente, vacío o de otro restaurante responde 400', async () => {
        const other = await reserveTable('r2')
        for (const code of ['RT-0000', '', other.reservationCode]) {
            const res = await request(app).post(`${base()}/validate-reservation`).set('Authorization', cliente).send({ code })
            expect(res.status).toBe(400)
            expect(res.body).toEqual({ error: 'InvalidReservationCodeError', message: expect.any(String) })
        }
    })

    it('occupy-reserved ocupa la mesa sin código y repetirlo responde 400', async () => {
        const reserved = await reserveTable()

        const res = await request(app)
            .post(`${base()}/occupy-reserved`)
            .set('Authorization', cliente)
            .send({ code: reserved.reservationCode })
        expect(res.status).toBe(200)
        expect(res.body).toMatchObject({ id: reserved.id, status: 'ocupada', reservationCode: null })

        const again = await request(app)
            .post(`${base()}/occupy-reserved`)
            .set('Authorization', cliente)
            .send({ code: reserved.reservationCode })
        expect(again.status).toBe(400)
        expect(again.body.error).toBe('InvalidReservationCodeError')
    })

    it('sin token responde 401 en ambas rutas', async () => {
        expect((await request(app).post(`${base()}/validate-reservation`).send({ code: 'RT-1234' })).status).toBe(401)
        expect((await request(app).post(`${base()}/occupy-reserved`).send({ code: 'RT-1234' })).status).toBe(401)
    })
})

describe('listado público de mesas', () => {
    it('sin token devuelve todas las mesas ordenadas por número y sin código', async () => {
        const now = new Date().toISOString()
        await dbConfig.run(
            'INSERT INTO restaurants (id, name, address, email, phone, owner_first_name, owner_last_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            ['r3', 'Restaurante r3', 'Calle Mayor 10', 'r3@resttek.com', '+34 612345678', 'Carlos', 'García', now, now]
        )
        const libre = await createTable({ number: 3, capacity: 2 }, 'r3')
        const reservada = await createTable({ number: 1, capacity: 4 }, 'r3')
        const ocupada = await createTable({ number: 2, capacity: 6 }, 'r3')
        await request(app).patch(`${base('r3')}/${reservada.id}/status`).set('Authorization', admin).send({ status: 'reservada' })
        await request(app).patch(`${base('r3')}/${ocupada.id}/status`).set('Authorization', admin).send({ status: 'ocupada' })

        const res = await request(app).get('/api/v1/public/restaurants/r3/tables')

        expect(res.status).toBe(200)
        expect(res.body).toEqual([
            { id: reservada.id, number: 1, description: 'Mesa de prueba', capacity: 4, status: 'reservada' },
            { id: ocupada.id, number: 2, description: 'Mesa de prueba', capacity: 6, status: 'ocupada' },
            { id: libre.id, number: 3, description: 'Mesa de prueba', capacity: 2, status: 'libre' }
        ])
    })

    it('un restaurante sin mesas devuelve una lista vacía', async () => {
        const res = await request(app).get('/api/v1/public/restaurants/sin-mesas/tables')
        expect(res.status).toBe(200)
        expect(res.body).toEqual([])
    })
})
