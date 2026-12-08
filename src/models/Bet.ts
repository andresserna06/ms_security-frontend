import { MatchStatus } from "./Match";

export type BetSelection = "HOME_WIN" | "DRAW" | "AWAY_WIN";
export type BetStatus = "PENDING" | "WON" | "LOST" | "VOID" | "CANCELLED";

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
