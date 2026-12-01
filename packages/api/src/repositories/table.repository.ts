import { Database } from '@config/database.js'
import type { Table, TableStatusType } from '@models/table.model.js'
import { normalizeTableStatus } from '@models/table.model.js'

interface TableRow {
    id: string
    restaurantId: string
    number: number
    description: string | null
    capacity: number
    status: string
    reservationCode: string | null
    createdAt: string
    updatedAt: string
}

const SELECT_TABLE = `SELECT id, restaurant_id as restaurantId, number, description, capacity, status,
    reservation_code as reservationCode, created_at as createdAt, updated_at as updatedAt FROM tables`

export interface TableRepository {
    findById(id: string): Promise<Table | null>
    findByRestaurantId(restaurantId: string): Promise<Table[]>
    save(table: Table): Promise<void>
    delete(id: string): Promise<void>
    findByReservationCode(restaurantId: string, code: string): Promise<Table | null>
    /**
     * Pasa la mesa a `ocupada` (borrando su código de reserva) solo si está en
     * `expectedStatus`. Devuelve true si la ha ocupado y false si no.
     */
    occupyIfStatus(id: string, expectedStatus: TableStatusType, updatedAt: string): Promise<boolean>
}

export class SqliteTableRepository implements TableRepository {
    constructor(private db: Database) {}

    async findById(id: string): Promise<Table | null> {
        const row = await this.db.get<TableRow>(`${SELECT_TABLE} WHERE id = ?`, [id])
        if (!row) return null
        return this.mapToTable(row)
    }

    async findByRestaurantId(restaurantId: string): Promise<Table[]> {
        const rows = await this.db.all<TableRow>(
            `${SELECT_TABLE} WHERE restaurant_id = ? ORDER BY number ASC`,
            [restaurantId]
        )
        return rows.map(row => this.mapToTable(row))
    }

    async save(table: Table): Promise<void> {
        const existing = await this.findById(table.id)
        if (existing) {
            await this.db.run(
                'UPDATE tables SET number = ?, description = ?, capacity = ?, status = ?, reservation_code = ?, updated_at = ? WHERE id = ?',
                [table.number, table.description, table.capacity, table.status, table.reservationCode, table.updatedAt, table.id]
            )
        } else {
            await this.db.run(
                'INSERT INTO tables (id, restaurant_id, number, description, capacity, status, reservation_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [table.id, table.restaurantId, table.number, table.description, table.capacity, table.status, table.reservationCode, table.createdAt, table.updatedAt]
            )
        }
    }

    async delete(id: string): Promise<void> {
        await this.db.run('DELETE FROM tables WHERE id = ?', [id])
    }

    async findByReservationCode(restaurantId: string, code: string): Promise<Table | null> {
        const row = await this.db.get<TableRow>(
            `${SELECT_TABLE} WHERE restaurant_id = ? AND status = 'reservada' AND UPPER(reservation_code) = UPPER(?)`,
            [restaurantId, code]
        )
        if (!row) return null
        return this.mapToTable(row)
    }

    async occupyIfStatus(id: string, expectedStatus: TableStatusType, updatedAt: string): Promise<boolean> {
        const result = await this.db.run(
            "UPDATE tables SET status = 'ocupada', reservation_code = NULL, updated_at = ? WHERE id = ? AND status = ?",
            [updatedAt, id, expectedStatus]
        )
        return result.changes > 0
    }

    private mapToTable(row: TableRow): Table {
        return {
            id: row.id,
            restaurantId: row.restaurantId,
            number: row.number,
            description: row.description ?? '',
            capacity: row.capacity,
            status: normalizeTableStatus(row.status),
            reservationCode: row.reservationCode ?? null,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt
        }
    }
}
