import {
  Bet,
  BetStatus,
  MyPaymentMethod,
  PlaceBetPayload,
  SettlementResult,
  UpdateBetPayload,
} from "../../models/Bet";
import { MatchOdds, MatchOddsPayload } from "../../models/MatchOdds";

// HU-GC-11. Los errores llegan como SportsApiError con el mensaje del backend.
export interface IBetService {
  // Aficionado
  getAvailableMatches(): Promise<MatchOdds[]>;
  getMyPaymentMethods(): Promise<MyPaymentMethod[]>;
  placeBet(payload: PlaceBetPayload): Promise<Bet>;
  getMyBets(status?: BetStatus): Promise<Bet[]>;
  updateBet(id: number, payload: UpdateBetPayload): Promise<Bet>;
  cancelBet(id: number): Promise<Bet>;
  // Nuevo checkout para una apuesta que aún no está pagada.
  retryPayment(id: number): Promise<Bet>;

  // Administrador deportivo
  getAllOdds(): Promise<MatchOdds[]>;
  getMatchOdds(matchId: number): Promise<MatchOdds | null>;
  setMatchOdds(matchId: number, payload: MatchOddsPayload): Promise<MatchOdds>;
  openBetting(matchId: number): Promise<MatchOdds>;
  closeBetting(matchId: number): Promise<MatchOdds>;
  getMatchBets(matchId: number): Promise<Bet[]>;
  settleMatch(matchId: number): Promise<SettlementResult>;
}
