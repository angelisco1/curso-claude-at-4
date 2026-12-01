export type TableStatus = 'libre' | 'ocupada' | 'reservada'

export interface PublicTable {
  id: string
  number: number
  description: string
  capacity: number
  status: TableStatus
}

export interface ReservedTable {
  id: string
  number: number
  description: string
  capacity: number
}

export interface Table extends PublicTable {
  restaurantId: string
  reservationCode: string | null
  createdAt: string
  updatedAt: string
}
