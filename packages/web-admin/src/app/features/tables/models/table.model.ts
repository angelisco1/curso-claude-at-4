export type TableStatus = 'libre' | 'ocupada' | 'reservada'

export interface Table {
  id: string
  restaurantId: string
  number: number
  description: string
  capacity: number
  status: TableStatus
  reservationCode: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateTableDto {
  number: number
  description: string
  capacity: number
}

export type UpdateTableDto = CreateTableDto
