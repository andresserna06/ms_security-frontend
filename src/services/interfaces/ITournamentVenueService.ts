import {
  ListTournamentVenuesFilters,
  TournamentVenue,
} from "../../models/TournamentVenue";

export interface ITournamentVenueService {
  getAll(filters?: ListTournamentVenuesFilters): Promise<TournamentVenue[]>;
  getByTournament(tournamentId: number): Promise<TournamentVenue[]>;
  getByVenue(venueId: number): Promise<TournamentVenue[]>;
  assign(tournamentId: number, venueId: number): Promise<TournamentVenue>;
  remove(tournamentId: number, venueId: number): Promise<void>;
  removeById(id: number): Promise<void>;
}
