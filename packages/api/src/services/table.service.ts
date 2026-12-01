import { randomUUID } from 'crypto'
import type { Table } from '@models/table.model.js'
import type { TableRepository } from '@repositories/table.repository.js'
import {
    InvalidTableNumberError,
    InvalidTableCapacityError,
    DuplicatedTableNumberError,
    RestaurantIdRequiredError,
    TableNotFoundError,
    TableInUseError
} from '@errors/DomainErrors.js'

export interface CreateTableDTO {
    restaurantId: string
    number: number
    description?: string | null
    capacity: number
}

export interface UpdateTableDTO {
    number: number
    description?: string | null
    capacity: number
}

export class TableService {
    constructor(private readonly tableRepository: TableRepository) {}

    async create(dto: CreateTableDTO): Promise<Table> {
        if (!dto.restaurantId || dto.restaurantId.trim() === '') {
            throw new RestaurantIdRequiredError()
        }

        const now = new Date().toISOString()
        const table = this.buildTable({
            id: randomUUID(),
            restaurantId: dto.restaurantId,
            number: dto.number,
            description: dto.description,
            capacity: dto.capacity,
            status: 'libre',
            reservationCode: null,
            createdAt: now,
            updatedAt: now
        })

        await this.ensureNumberIsFree(table)
        await this.tableRepository.save(table)
        return table
    }

    async update(restaurantId: string, id: string, dto: UpdateTableDTO): Promise<Table> {
        const existing = await this.getOrFail(restaurantId, id)

        const updated = this.buildTable({
            ...existing,
            number: dto.number,
            description: dto.description,
            capacity: dto.capacity,
            updatedAt: new Date().toISOString()
        })

        await this.ensureNumberIsFree(updated)
        await this.tableRepository.save(updated)
        return updated
    }

    async delete(restaurantId: string, id: string): Promise<void> {
        const existing = await this.getOrFail(restaurantId, id)
        if (existing.status === 'ocupada') {
            throw new TableInUseError()
        }
        await this.tableRepository.delete(id)
    }

    async findById(restaurantId: string, id: string): Promise<Table | null> {
        const table = await this.tableRepository.findById(id)
        if (!table || table.restaurantId !== restaurantId) return null
        return table
    }

    async findByRestaurantId(restaurantId: string): Promise<Table[]> {
        return this.tableRepository.findByRestaurantId(restaurantId)
    }

    private async getOrFail(restaurantId: string, id: string): Promise<Table> {
        const table = await this.findById(restaurantId, id)
        if (!table) {
            throw new TableNotFoundError()
        }
        return table
    }

    private async ensureNumberIsFree(table: Table): Promise<void> {
        const tables = await this.tableRepository.findByRestaurantId(table.restaurantId)
        if (tables.some(t => t.number === table.number && t.id !== table.id)) {
            throw new DuplicatedTableNumberError()
        }
    }

    private buildTable(props: Omit<Table, 'description'> & { description?: string | null | undefined }): Table {
        if (!Number.isInteger(props.number) || props.number <= 0) {
            throw new InvalidTableNumberError()
        }
        if (!Number.isInteger(props.capacity) || props.capacity < 1) {
            throw new InvalidTableCapacityError()
        }

        return {
            id: props.id,
            restaurantId: props.restaurantId,
            number: props.number,
            description: typeof props.description === 'string' ? props.description.trim() : '',
            capacity: props.capacity,
            status: props.status,
            reservationCode: props.reservationCode,
            createdAt: props.createdAt,
            updatedAt: props.updatedAt
        }
    }
}
