import {
  Bet,
  BetStatus,
  MyPaymentMethod,
  PlaceBetPayload,
  SettlementResult,
  UpdateBetPayload,
} from "../models/Bet";
import { MatchOdds, MatchOddsPayload } from "../models/MatchOdds";
import { IBetService } from "./interfaces/IBetService";
import { SportsApiError, sportsRequest } from "./sportsHttp";

const toBets = (data: Bet[]): Bet[] =>
  Array.isArray(data) ? data.map((bet) => new Bet(bet)) : [];

const toOddsList = (data: MatchOdds[]): MatchOdds[] =>
  Array.isArray(data) ? data.map((odds) => new MatchOdds(odds)) : [];

export class BetService implements IBetService {
  async getAvailableMatches(): Promise<MatchOdds[]> {
    return toOddsList(await sportsRequest<MatchOdds[]>("/match-odds?open=true"));
  }

  async getMyPaymentMethods(): Promise<MyPaymentMethod[]> {
    const data = await sportsRequest<MyPaymentMethod[]>("/bets/payment-methods");
    return Array.isArray(data) ? data : [];
  }

  async placeBet(payload: PlaceBetPayload): Promise<Bet> {
    return new Bet(
      await sportsRequest<Bet>("/bets", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  }

  async getMyBets(status?: BetStatus): Promise<Bet[]> {
    const query = status ? `?status=${status}` : "";
    return toBets(await sportsRequest<Bet[]>(`/bets/mine${query}`));
  }

  async updateBet(id: number, payload: UpdateBetPayload): Promise<Bet> {
    return new Bet(
      await sportsRequest<Bet>(`/bets/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    );
  }

  async cancelBet(id: number): Promise<Bet> {
    return new Bet(await sportsRequest<Bet>(`/bets/${id}/cancel`, { method: "PATCH" }));
  }

  async retryPayment(id: number): Promise<Bet> {
    return new Bet(await sportsRequest<Bet>(`/bets/${id}/payment`, { method: "POST" }));
  }

  async getAllOdds(): Promise<MatchOdds[]> {
    return toOddsList(await sportsRequest<MatchOdds[]>("/match-odds"));
  }

  // null cuando el partido aún no tiene cuotas (404).
  async getMatchOdds(matchId: number): Promise<MatchOdds | null> {
    try {
      return new MatchOdds(await sportsRequest<MatchOdds>(`/matches/${matchId}/odds`));
    } catch (error) {
      if (error instanceof SportsApiError && error.status === 404) return null;
      throw error;
    }
  }

  async setMatchOdds(matchId: number, payload: MatchOddsPayload): Promise<MatchOdds> {
    return new MatchOdds(
      await sportsRequest<MatchOdds>(`/matches/${matchId}/odds`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    );
  }

  async openBetting(matchId: number): Promise<MatchOdds> {
    return new MatchOdds(
      await sportsRequest<MatchOdds>(`/matches/${matchId}/odds/open`, { method: "PATCH" }),
    );
  }

  async closeBetting(matchId: number): Promise<MatchOdds> {
    return new MatchOdds(
      await sportsRequest<MatchOdds>(`/matches/${matchId}/odds/close`, { method: "PATCH" }),
    );
  }

  async getMatchBets(matchId: number): Promise<Bet[]> {
    return toBets(await sportsRequest<Bet[]>(`/matches/${matchId}/bets`));
  }

  async settleMatch(matchId: number): Promise<SettlementResult> {
    return sportsRequest<SettlementResult>(`/matches/${matchId}/bets/settlement`, {
      method: "POST",
    });
  }
}
