import type { TableRepository } from '@repositories/table.repository.js'
import type { Table, TableStatusType } from '@models/table.model.js'

export class MockTableRepository implements TableRepository {
    private tables: Map<string, Table> = new Map()

    async findById(id: string): Promise<Table | null> {
        const table = this.tables.get(id)
        return table ? { ...table } : null
    }

    async findByRestaurantId(restaurantId: string): Promise<Table[]> {
        return Array.from(this.tables.values())
            .filter(t => t.restaurantId === restaurantId)
            .sort((a, b) => a.number - b.number)
            .map(t => ({ ...t }))
    }

    async save(table: Table): Promise<void> {
        this.tables.set(table.id, { ...table })
    }

    async delete(id: string): Promise<void> {
        this.tables.delete(id)
    }

    async findByReservationCode(restaurantId: string, code: string): Promise<Table | null> {
        const wanted = code.toUpperCase()
        const table = Array.from(this.tables.values()).find(t =>
            t.restaurantId === restaurantId &&
            t.status === 'reservada' &&
            t.reservationCode?.toUpperCase() === wanted
        )
        return table ? { ...table } : null
    }

    async occupyIfStatus(id: string, expectedStatus: TableStatusType, updatedAt: string): Promise<boolean> {
        const table = this.tables.get(id)
        if (!table || table.status !== expectedStatus) return false
        this.tables.set(id, { ...table, status: 'ocupada', reservationCode: null, updatedAt })
        return true
    }
}
