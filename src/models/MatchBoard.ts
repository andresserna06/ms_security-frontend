import { MatchStatus } from "./Match";

export interface BoardTeam {
  id: number;
  name: string;
  city?: string | null;
  logo?: string | null;
}

export interface BoardSport {
  id: number;
  name: string;
}

export interface BoardVenue {
  id: number;
  name: string;
  city?: string | null;
}

export interface BoardMatch {
  id: number;
  status: MatchStatus;
  scheduledAt: string;
  homeScore: number | null;
  awayScore: number | null;
  homeTeam: BoardTeam | null;
  awayTeam: BoardTeam | null;
  sport: BoardSport | null;
  venue: BoardVenue | null;
}

export interface BoardBall {
  id: number;
  serialNumber: string;
  matchId: number;
  x: number | null;
  y: number | null;
  recordedAt: string | null;
}

export type TeamSide = "HOME" | "AWAY";

export interface BoardPlayer {
  id: number;
  userId: number;
  document: string;
  position?: string | null;
  jerseyNumber?: number | null;
  teamId: number;
  teamSide: TeamSide;
  x: number | null;
  y: number | null;
  recordedAt: string | null;
}

export interface MatchBoard {
  match: BoardMatch;
  ball: BoardBall | null;
  players: BoardPlayer[];
}

export type TrackingTargetType = "PLAYER" | "BALL";

export interface PositionUpdate {
  id?: number;
  matchId: number;
  targetType: TrackingTargetType;
  ballId: number | null;
  playerId: number | null;
  x: number;
  y: number;
  recordedAt: string;
}

export interface PositionsBatchPayload {
  matchId: number;
  positions: PositionUpdate[];
}
