import { Venue } from "../../models/Venue";

export interface IVenueService {
  getAll(): Promise<Venue[]>;
  getById(id: number): Promise<Venue>;
}
