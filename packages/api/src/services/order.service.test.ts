import { describe, it, expect, beforeEach } from 'vitest'
import { OrderService } from './order.service.js'
import { MockOrderRepository } from '@repositories/mocks/MockOrderRepository.js'
import type { Order } from '@models/order.model.js'
import { MockTableRepository } from '@repositories/mocks/MockTableRepository.js'
import type { Table } from '@models/table.model.js'
import { OrderNotFoundError, InvalidOrderStatusError, InvalidOrderTableError } from '@errors/DomainErrors.js'

describe('OrderService.updateItemStatus', () => {
    let repo: MockOrderRepository
    let service: OrderService
    let testOrder: Order

    beforeEach(async () => {
        repo = new MockOrderRepository()
        service = new OrderService(repo, new MockTableRepository())

        testOrder = {
            id: 'order-1',
            restaurantId: 'rest-1',
            tableId: null,
            clientId: null,
            createdAt: new Date(),
            items: [
                { id: 'item-1', dishId: 'dish-1', quantity: 1, notes: null, status: 'pendiente' }
            ]
        }
        await repo.create(testOrder)
    })

    it('should update the status of an item successfully', async () => {
        await service.updateItemStatus('order-1', 'item-1', 'preparando')
        const updatedItem = testOrder.items[0]!
        expect(updatedItem.status).toBe('preparando')
    })

    it('should throw an error if the order does not exist', async () => {
        await expect(service.updateItemStatus('order-bad', 'item-1', 'preparando'))
            .rejects.toThrow(OrderNotFoundError)
    })

    it('should throw an error if the item does not exist inside the order', async () => {
        await expect(service.updateItemStatus('order-1', 'item-bad', 'preparando'))
            .rejects.toThrow(OrderNotFoundError)
    })

    it('should throw DomainError if status is invalid', async () => {
        await expect(service.updateItemStatus('order-1', 'item-1', 'invalid-status'))
            .rejects.toThrow(InvalidOrderStatusError)
    })
})

describe('OrderService.create con mesa', () => {
    let orders: MockOrderRepository
    let tables: MockTableRepository
    let service: OrderService

    function table(overrides: Partial<Table>): Table {
        const now = new Date().toISOString()
        return {
            id: 'table-1', restaurantId: 'rest-1', number: 1, description: '', capacity: 4,
            status: 'ocupada', reservationCode: null, createdAt: now, updatedAt: now,
            ...overrides
        }
    }

    const request = (tableId: string | null) => ({
        restaurantId: 'rest-1',
        tableId,
        clientId: 'client-1',
        items: [{ dishId: 'dish-1', quantity: 2, notes: null }]
    })

    beforeEach(async () => {
        orders = new MockOrderRepository()
        tables = new MockTableRepository()
        service = new OrderService(orders, tables)
        await tables.save(table({ id: 'ocupada' }))
        await tables.save(table({ id: 'libre', number: 2, status: 'libre' }))
        await tables.save(table({ id: 'reservada', number: 3, status: 'reservada', reservationCode: 'RT-1234' }))
        await tables.save(table({ id: 'otro-restaurante', restaurantId: 'rest-2', number: 1 }))
    })

    it('crea el pedido con una mesa ocupada del mismo restaurante', async () => {
        const order = await service.create(request('ocupada'))
        expect(order.tableId).toBe('ocupada')
        expect(orders.orders).toHaveLength(1)
        expect(order.items).toHaveLength(2)
    })

    it('crea el pedido sin mesa', async () => {
        const order = await service.create(request(null))
        expect(order.tableId).toBeNull()
        expect(orders.orders).toHaveLength(1)
    })

    it.each(['no-existe', 'otro-restaurante', 'libre', 'reservada'])('lanza InvalidOrderTableError con la mesa %s y no guarda el pedido', async (tableId) => {
        await expect(service.create(request(tableId))).rejects.toThrow(InvalidOrderTableError)
        expect(orders.orders).toHaveLength(0)
    })
})
