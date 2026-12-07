import { Venue } from "../models/Venue";
import { IVenueService } from "./interfaces/IVenueService";
import { sportsRequest } from "./sportsHttp";

export class VenueService implements IVenueService {
  private readonly endpoint = "/venues";

  async getAll(): Promise<Venue[]> {
    const data = await sportsRequest<Venue[]>(this.endpoint);
    return Array.isArray(data) ? data.map((v) => new Venue(v)) : [];
  }

  async getById(id: number): Promise<Venue> {
    const data = await sportsRequest<Venue>(`${this.endpoint}/${id}`);
    return new Venue(data);
  }
}
