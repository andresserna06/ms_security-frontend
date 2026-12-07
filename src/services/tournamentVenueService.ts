import {
  ListTournamentVenuesFilters,
  TournamentVenue,
} from "../models/TournamentVenue";
import { ITournamentVenueService } from "./interfaces/ITournamentVenueService";
import { sportsRequest } from "./sportsHttp";

function buildQuery(filters?: ListTournamentVenuesFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.tournamentId !== undefined) {
    params.set("tournamentId", String(filters.tournamentId));
  }
  if (filters.venueId !== undefined) {
    params.set("venueId", String(filters.venueId));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export class TournamentVenueService implements ITournamentVenueService {
  async getAll(
    filters?: ListTournamentVenuesFilters,
  ): Promise<TournamentVenue[]> {
    const data = await sportsRequest<TournamentVenue[]>(
      `/tournament-venues${buildQuery(filters)}`,
    );
    return Array.isArray(data) ? data.map((tv) => new TournamentVenue(tv)) : [];
  }

  async getByTournament(tournamentId: number): Promise<TournamentVenue[]> {
    const data = await sportsRequest<TournamentVenue[]>(
      `/tournaments/${tournamentId}/venues`,
    );
    return Array.isArray(data) ? data.map((tv) => new TournamentVenue(tv)) : [];
  }

  async getByVenue(venueId: number): Promise<TournamentVenue[]> {
    const data = await sportsRequest<TournamentVenue[]>(
      `/venues/${venueId}/tournaments`,
    );
    return Array.isArray(data) ? data.map((tv) => new TournamentVenue(tv)) : [];
  }

  async assign(
    tournamentId: number,
    venueId: number,
  ): Promise<TournamentVenue> {
    const data = await sportsRequest<TournamentVenue>(
      `/tournaments/${tournamentId}/venues/${venueId}`,
      { method: "POST" },
    );
    return new TournamentVenue(data);
  }

  async remove(tournamentId: number, venueId: number): Promise<void> {
    await sportsRequest<void>(
      `/tournaments/${tournamentId}/venues/${venueId}`,
      { method: "DELETE" },
    );
  }

  async removeById(id: number): Promise<void> {
    await sportsRequest<void>(`/tournament-venues/${id}`, {
      method: "DELETE",
    });
  }
}
