import { Match, MatchCreatePayload, MatchFinishPayload, MatchResultPayload, MatchUpdatePayload } from "../../models/Match";

export interface MatchQueryFilters {
  tournamentId?: number;
  phaseId?: number;
  salesEnabled?: boolean;
}

export interface IMatchService {
  getAll(filters?: MatchQueryFilters): Promise<Match[]>;
  getById(id: number): Promise<Match>;
  getByPhase(phaseId: number): Promise<Match[]>;
  create(phaseId: number, payload: MatchCreatePayload): Promise<Match>;
  update(id: number, payload: MatchUpdatePayload): Promise<Match>;
  remove(id: number): Promise<void>;
  start(id: number): Promise<Match | void>;
  // HU-GC-11: cancela el partido y anula sus apuestas pendientes.
  cancel(id: number): Promise<Match | void>;
  saveResult(id: number, payload: MatchResultPayload): Promise<Match | void>;
  finish(id: number, payload: MatchFinishPayload): Promise<Match | void>;
  enableTicketSales(id: number): Promise<Match | void>;
  disableTicketSales(id: number): Promise<Match | void>;
}
