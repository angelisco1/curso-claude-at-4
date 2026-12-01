import { randomUUID } from 'crypto'
import type { Table } from '@models/table.model.js'
import { normalizeTableStatus } from '@models/table.model.js'
import type { TableRepository } from '@repositories/table.repository.js'
import {
    InvalidTableNumberError,
    InvalidTableCapacityError,
    DuplicatedTableNumberError,
    RestaurantIdRequiredError,
    TableNotFoundError,
    TableInUseError,
    TableNotAvailableError,
    InvalidPeopleCountError,
    InvalidReservationCodeError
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

export type PublicTable = Pick<Table, 'id' | 'number' | 'description' | 'capacity' | 'status'>

export type ReservedTable = Pick<Table, 'id' | 'number' | 'description' | 'capacity'>

export type ReservationCodeGenerator = () => string

export const generateReservationCode: ReservationCodeGenerator = () =>
    `RT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`

const MAX_CODE_ATTEMPTS = 50

export class TableService {
    constructor(
        private readonly tableRepository: TableRepository,
        private readonly generateCode: ReservationCodeGenerator = generateReservationCode
    ) {}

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

    async updateStatus(restaurantId: string, id: string, status: string): Promise<Table> {
        const newStatus = normalizeTableStatus(status)
        const existing = await this.getOrFail(restaurantId, id)

        let reservationCode: string | null = null
        if (newStatus === 'reservada') {
            reservationCode = existing.status === 'reservada' && existing.reservationCode
                ? existing.reservationCode
                : await this.generateUniqueCode(restaurantId)
        }

        const updated: Table = {
            ...existing,
            status: newStatus,
            reservationCode,
            updatedAt: new Date().toISOString()
        }

        await this.tableRepository.save(updated)
        return updated
    }

    async findPublicByRestaurant(restaurantId: string): Promise<PublicTable[]> {
        const tables = await this.tableRepository.findByRestaurantId(restaurantId)
        return tables.map(({ id, number, description, capacity, status }) => ({ id, number, description, capacity, status }))
    }

    async occupy(restaurantId: string, id: string, people?: number): Promise<Table> {
        const existing = await this.getOrFail(restaurantId, id)

        if (people !== undefined && people !== null) {
            if (!Number.isInteger(people) || people < 1 || people > existing.capacity) {
                throw new InvalidPeopleCountError()
            }
        }

        const occupied = await this.tableRepository.occupyIfStatus(id, 'libre', new Date().toISOString())
        if (!occupied) {
            throw new TableNotAvailableError()
        }
        return this.getOrFail(restaurantId, id)
    }

    async validateReservation(restaurantId: string, code: string): Promise<ReservedTable> {
        const { id, number, description, capacity } = await this.findReservedOrFail(restaurantId, code)
        return { id, number, description, capacity }
    }

    async occupyReserved(restaurantId: string, code: string): Promise<Table> {
        const reserved = await this.findReservedOrFail(restaurantId, code)

        const occupied = await this.tableRepository.occupyIfStatus(reserved.id, 'reservada', new Date().toISOString())
        if (!occupied) {
            throw new InvalidReservationCodeError()
        }
        return this.getOrFail(restaurantId, reserved.id)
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

    private async findReservedOrFail(restaurantId: string, code: string): Promise<Table> {
        const normalizedCode = typeof code === 'string' ? code.trim().toUpperCase() : ''
        if (!normalizedCode) {
            throw new InvalidReservationCodeError()
        }

        const table = await this.tableRepository.findByReservationCode(restaurantId, normalizedCode)
        if (!table) {
            throw new InvalidReservationCodeError()
        }
        return table
    }

    private async generateUniqueCode(restaurantId: string): Promise<string> {
        const tables = await this.tableRepository.findByRestaurantId(restaurantId)
        const used = new Set(tables.filter(t => t.status === 'reservada').map(t => t.reservationCode))

        for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
            const code = this.generateCode()
            if (!used.has(code)) return code
        }
        throw new Error('No se pudo generar un código de reserva único')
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
