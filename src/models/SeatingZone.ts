export interface SeatingZoneVenueRef {
  id: number;
  name: string;
}

export interface SeatingZonePayload {
  venueId: number;
  name: string;
  capacity?: number | null;
  price: number;
  active?: boolean;
}

export interface SeatingZoneQueryFilters {
  venueId?: number;
  active?: boolean;
  all?: boolean;
}

export class SeatingZone {
  id!: number;
  venueId!: number;
  name!: string;
  capacity!: number | null;
  price!: number;
  active!: boolean;
  venue?: SeatingZoneVenueRef;

  constructor(
    data?: Partial<SeatingZone> & {
      venue_id?: number | string;
      venue?: Partial<SeatingZoneVenueRef> | null;
    },
  ) {
    if (data) {
      Object.assign(this, data);

      const rawVenueId = data.venueId ?? data.venue_id ?? data.venue?.id;
      if (rawVenueId !== undefined && rawVenueId !== null && rawVenueId !== "") {
        this.venueId = Number(rawVenueId);
      }

      if (data.capacity === undefined || data.capacity === null || data.capacity === ("" as unknown)) {
        this.capacity = data.capacity === 0 ? 0 : (data.capacity ?? null);
      } else {
        this.capacity = Number(data.capacity);
      }

      if (data.price !== undefined && data.price !== null && data.price !== ("" as unknown)) {
        this.price = Number(data.price);
      }

      if (data.active === undefined) {
        this.active = true;
      } else {
        this.active = Boolean(data.active);
      }

      if (data.venue && data.venue.id !== undefined && data.venue.name !== undefined) {
        this.venue = { id: Number(data.venue.id), name: String(data.venue.name) };
      }
    }
  }
}
