export interface VenueRef {
  id: number;
  name: string;
}

export type VenueSummary = VenueRef;

export interface VenuePayload {
  name: string;
  city: string;
  address?: string | null;
  capacity?: number | null;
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

export class Venue {
  id!: number;
  name!: string;
  city!: string;
  address!: string | null;
  capacity!: number | null;
  active!: boolean;
  parentVenueId!: number | null;
  parentVenue?: VenueRef | null;
  subVenuesCount?: number;

  constructor(
    data?: Partial<Venue> & {
      parent_venue_id?: number | string | null;
      parentVenue?: Partial<VenueRef> | null;
    },
  ) {
    if (data) {
      Object.assign(this, data);

      const rawParent = data.parentVenueId ?? data.parent_venue_id;
      this.parentVenueId =
        rawParent === undefined || rawParent === null || rawParent === ("" as unknown)
          ? null
          : Number(rawParent);

      this.address = data.address ?? null;
      this.capacity =
        data.capacity === undefined || data.capacity === null || data.capacity === ("" as unknown)
          ? null
          : Number(data.capacity);
      this.active = data.active === undefined ? true : Boolean(data.active);

      if (data.parentVenue && data.parentVenue.id !== undefined && data.parentVenue.name !== undefined) {
        this.parentVenue = { id: Number(data.parentVenue.id), name: String(data.parentVenue.name) };
      } else if (data.parentVenue === null) {
        this.parentVenue = null;
      }
    }
  }
}
