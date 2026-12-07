import {
  ListSubVenuesFilters,
  ListVenuesFilters,
  Venue,
  VenuePayload,
} from "../../models/Venue";

export interface IVenueService {
  getAll(filters?: ListVenuesFilters): Promise<Venue[]>;
  getById(id: number): Promise<Venue>;
  getSubVenues(id: number, filters?: ListSubVenuesFilters): Promise<Venue[]>;
  create(payload: VenuePayload): Promise<Venue>;
  update(id: number, payload: VenuePayload): Promise<Venue>;
  activate(id: number): Promise<Venue>;
  deactivate(id: number): Promise<Venue>;
  remove(id: number): Promise<void>;
}
