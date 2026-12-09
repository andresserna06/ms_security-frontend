import { MatchStatus } from "./Match";

export type BetSelection = "HOME_WIN" | "DRAW" | "AWAY_WIN";
export type BetStatus =
  | "AWAITING_PAYMENT"
  | "PAYMENT_FAILED"
  | "PENDING"
  | "WON"
  | "LOST"
  | "VOID"
  | "CANCELLED";

export interface BetMatch {
  id: number;
  homeTeamName: string | null;
  awayTeamName: string | null;
  scheduledAt: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
}

// Nunca incluye la referencia (número de tarjeta o cuenta).
export interface BetPaymentMethod {
  id: number;
  alias: string;
  type: string | null;
}

// Checkout de ePayco (o de la pasarela de pruebas) que abrió la petición:
// al apostar, al subir el valor o al reintentar el pago.
export interface BetCheckout {
  gateway: "EPAYCO" | "FAKE";
  reference: string;
  status: "PENDING" | "FAILED";
  checkoutUrl: string | null;
  // Lo que cobra este checkout: el valor de la apuesta o la diferencia.
  amount: number;
}

// HU-GC-11: apuesta de un aficionado sobre un partido.
export class Bet {
  id!: number;
  fanId!: number;
  match!: BetMatch;
  fanPaymentMethod!: BetPaymentMethod;
  selection!: BetSelection;
  odds!: number;
  amount!: number;
  potentialPayout!: number;
  status!: BetStatus;
  payoutAmount!: number | null;
  placedAt!: string;
  updatedAt!: string;
  cancelledAt!: string | null;
  settledAt!: string | null;
  // null mientras no se ha pagado el valor de la apuesta.
  paidAt!: string | null;
  // Valor nuevo que espera el pago de la diferencia.
  pendingAmount!: number | null;
  // Devoluciones registradas (bajó el valor o canceló después de pagar).
  refundedAmount!: number;
  checkout?: BetCheckout;

  constructor(data?: Partial<Bet>) {
    if (data) Object.assign(this, data);
  }
}

export interface PlaceBetPayload {
  matchId: number;
  selection: BetSelection;
  amount: number;
  fanPaymentMethodId: number;
}

export interface UpdateBetPayload {
  amount?: number;
  fanPaymentMethodId?: number;
}

// Métodos de pago activos del aficionado para elegir al apostar.
export interface MyPaymentMethod {
  id: number;
  alias: string;
  paymentMethodId: number;
}

export interface SettlementResult {
  matchId: number;
  settled: number;
  won: number;
  lost: number;
  voided: number;
  alreadySettled: number;
}
