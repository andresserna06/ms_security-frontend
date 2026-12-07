export interface VenueSummary {
  id: number;
  name: string;
}

export class Venue {
  id!: number;
  name!: string;
  city!: string;
  address?: string | null;
  capacity?: number | null;
  active!: boolean;
  parentVenueId?: number | null;
  parentVenue?: VenueSummary | null;
  subVenuesCount?: number;

  constructor(data?: Partial<Venue>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

export interface VenuePayload {
  name: string;
  city: string;
  address?: string;
  capacity?: number;
  active?: boolean;
  parentVenueId?: number | null;
}

export interface ListVenuesFilters {
  active?: boolean;
  all?: boolean;
  name?: string;
  city?: string;
  parentVenueId?: number;
}

export interface ListSubVenuesFilters {
  active?: boolean;
  all?: boolean;
}
