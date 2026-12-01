import { HttpErrorResponse } from '@angular/common/http'

export const TABLE_UNAVAILABLE_MESSAGE = 'Esta mesa ya no está disponible. Elige otra.'
export const INVALID_RESERVATION_MESSAGE = 'No encontramos ninguna reserva con ese código. Revísalo o elige una mesa libre.'
export const GENERIC_ERROR_MESSAGE = 'No se pudo completar la operación. Inténtalo de nuevo.'

const UNAVAILABLE_CODES = ['TableNotAvailableError', 'TableNotFoundError', 'InvalidPeopleCountError']

/** Código de error de la API (`{ error, message }`), o null si no viene. */
export function apiErrorCode(err: unknown): string | null {
  if (err instanceof HttpErrorResponse && err.error && typeof err.error.error === 'string') {
    return err.error.error
  }
  return null
}

export function isTableUnavailable(err: unknown): boolean {
  const code = apiErrorCode(err)
  return code !== null && UNAVAILABLE_CODES.includes(code)
}

export function isInvalidReservation(err: unknown): boolean {
  return apiErrorCode(err) === 'InvalidReservationCodeError'
}
