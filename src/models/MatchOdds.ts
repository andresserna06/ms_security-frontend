import { MatchStatus } from "./Match";

export interface MatchOddsTeam {
  id: number;
  name: string;
}

// HU-GC-11: cuotas de un partido y si recibe apuestas.
export class MatchOdds {
  matchId!: number;
  homeTeam!: MatchOddsTeam | null;
  awayTeam!: MatchOddsTeam | null;
  scheduledAt!: string;
  matchStatus!: MatchStatus;
  homeWinOdds!: number;
  drawOdds!: number | null;
  awayWinOdds!: number;
  // Bandera que define el administrador.
  bettingOpen!: boolean;
  // true solo si se puede apostar ahora (bandera + partido sin iniciar).
  acceptingBets!: boolean;
  updatedAt!: string;

  constructor(data?: Partial<MatchOdds>) {
    if (data) Object.assign(this, data);
  }
}

export interface MatchOddsPayload {
  homeWinOdds: number;
  drawOdds: number | null;
  awayWinOdds: number;
}
