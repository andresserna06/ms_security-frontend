export interface TournamentVenueTournamentSummary {
  id: number;
  name: string;
  startDate?: string;
  status?: string;
  active: boolean;
}

export interface TournamentVenueVenueSummary {
  id: number;
  name: string;
  city: string;
  address?: string | null;
  capacity?: number | null;
  active: boolean;
  parentVenueId?: number | null;
}

export class TournamentVenue {
  id!: number;
  tournamentId!: number;
  venueId!: number;
  tournament?: TournamentVenueTournamentSummary;
  venue?: TournamentVenueVenueSummary;

  constructor(data?: Partial<TournamentVenue>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

export interface ListTournamentVenuesFilters {
  tournamentId?: number;
  venueId?: number;
}
