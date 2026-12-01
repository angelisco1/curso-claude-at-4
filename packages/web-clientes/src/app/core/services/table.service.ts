import { Injectable, inject } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable } from 'rxjs'
import { API_URL } from '@resttek/web-shared'
import { PublicTable, ReservedTable, Table } from '../models/table.model'

@Injectable({ providedIn: 'root' })
export class TableService {
  private readonly http = inject(HttpClient)
  private readonly apiUrl = inject(API_URL)

  getTables(restaurantId: string): Observable<PublicTable[]> {
    return this.http.get<PublicTable[]>(`${this.apiUrl}/public/restaurants/${restaurantId}/tables`)
  }

  occupy(restaurantId: string, tableId: string, people?: number): Observable<Table> {
    const body = people === undefined ? {} : { people }
    return this.http.post<Table>(`${this.tablesUrl(restaurantId)}/${tableId}/occupy`, body)
  }

  validateReservation(restaurantId: string, code: string): Observable<ReservedTable> {
    return this.http.post<ReservedTable>(`${this.tablesUrl(restaurantId)}/validate-reservation`, { code })
  }

  occupyReserved(restaurantId: string, code: string): Observable<Table> {
    return this.http.post<Table>(`${this.tablesUrl(restaurantId)}/occupy-reserved`, { code })
  }

  private tablesUrl(restaurantId: string): string {
    return `${this.apiUrl}/restaurants/${restaurantId}/tables`
  }
}
