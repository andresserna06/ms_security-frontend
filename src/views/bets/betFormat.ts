import { BetSelection, BetStatus } from '../../models/Bet'
import { MatchStatus } from '../../models/Match'

// Utilidades de presentación compartidas por las vistas de apuestas (HU-GC-11).

export const SELECTION_LABELS: Record<BetSelection, string> = {
  HOME_WIN: 'Gana local',
  DRAW: 'Empate',
  AWAY_WIN: 'Gana visitante',
}

export const STATUS_LABELS: Record<BetStatus, string> = {
  AWAITING_PAYMENT: 'Esperando pago',
  PAYMENT_FAILED: 'Pago rechazado',
  PENDING: 'Pendiente',
  WON: 'Ganada',
  LOST: 'Perdida',
  VOID: 'Anulada',
  CANCELLED: 'Cancelada',
}

export const STATUS_COLORS: Record<BetStatus, string> = {
  AWAITING_PAYMENT: 'info',
  PAYMENT_FAILED: 'danger',
  PENDING: 'warning',
  WON: 'success',
  LOST: 'danger',
  VOID: 'secondary',
  CANCELLED: 'dark',
}

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  SCHEDULED: 'Programado',
  IN_PROGRESS: 'En juego',
  FINISHED: 'Finalizado',
  CANCELLED: 'Cancelado',
}

const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : moneyFormatter.format(value)
}

export function formatOdds(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : value.toFixed(2)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
}

export function matchLabel(
  home: string | null | undefined,
  away: string | null | undefined,
): string {
  return `${home || 'Local'} vs ${away || 'Visitante'}`
}

// Pago si gana: valor × cuota, a 2 decimales (igual que el backend).
export function estimatePayout(amount: number, odds: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(odds)) return 0
  return Math.round(amount * odds * 100) / 100
}

// El backend responde FORBIDDEN cuando el usuario no tiene perfil de aficionado.
export const isForbidden = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  (error as { errorCase?: unknown }).errorCase === 'FORBIDDEN'

export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback
