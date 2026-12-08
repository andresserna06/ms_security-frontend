import {
  SeatingZone,
  SeatingZonePayload,
  SeatingZoneQueryFilters,
} from "../models/SeatingZone";
import { ISeatingZoneService } from "./interfaces/ISeatingZoneService";
import { sportsRequest } from "./sportsHttp";

function sanitizePayload(payload: SeatingZonePayload): SeatingZonePayload {
  const body: SeatingZonePayload = {
    venueId: Number(payload.venueId),
    name: payload.name.trim(),
    price: Number(payload.price),
  };

  if (
    payload.capacity === undefined ||
    payload.capacity === null ||
    (payload.capacity as unknown) === ""
  ) {
    body.capacity = null;
  } else {
    body.capacity = Number(payload.capacity);
  }

  if (payload.active !== undefined) {
    body.active = Boolean(payload.active);
  }

  return body;
}

function buildQuery(filters?: SeatingZoneQueryFilters): string {
  const params = new URLSearchParams();
  if (filters?.venueId !== undefined) params.set("venueId", String(filters.venueId));
  if (filters?.active !== undefined) params.set("active", String(filters.active));
  if (filters?.all !== undefined) params.set("all", String(filters.all));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export class SeatingZoneService implements ISeatingZoneService {
  private readonly endpoint = "/seating-zones";

  async getAll(filters?: SeatingZoneQueryFilters): Promise<SeatingZone[]> {
    const data = await sportsRequest<SeatingZone[]>(`${this.endpoint}${buildQuery(filters)}`);
    return Array.isArray(data) ? data.map((z) => new SeatingZone(z)) : [];
  }

  async getByVenue(
    venueId: number,
    filters?: { active?: boolean; all?: boolean },
  ): Promise<SeatingZone[]> {
    const params = new URLSearchParams();
    if (filters?.active !== undefined) params.set("active", String(filters.active));
    if (filters?.all !== undefined) params.set("all", String(filters.all));
    const query = params.toString();
    const path = `/venues/${venueId}/seating-zones${query ? `?${query}` : ""}`;
    const data = await sportsRequest<SeatingZone[]>(path);
    return Array.isArray(data) ? data.map((z) => new SeatingZone(z)) : [];
  }

  async getById(id: number): Promise<SeatingZone> {
    const data = await sportsRequest<SeatingZone>(`${this.endpoint}/${id}`);
    return new SeatingZone(data);
  }

  async create(payload: SeatingZonePayload): Promise<SeatingZone> {
    const data = await sportsRequest<SeatingZone>(this.endpoint, {
      method: "POST",
      body: JSON.stringify(sanitizePayload(payload)),
    });
    return new SeatingZone(data);
  }

  async update(id: number, payload: SeatingZonePayload): Promise<SeatingZone> {
    const data = await sportsRequest<SeatingZone>(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(sanitizePayload(payload)),
    });
    return new SeatingZone(data);
  }

  async activate(id: number): Promise<SeatingZone> {
    const data = await sportsRequest<SeatingZone>(`${this.endpoint}/${id}/activate`, {
      method: "PATCH",
    });
    return new SeatingZone(data);
  }

  async deactivate(id: number): Promise<SeatingZone> {
    const data = await sportsRequest<SeatingZone>(`${this.endpoint}/${id}/deactivate`, {
      method: "PATCH",
    });
    return new SeatingZone(data);
  }

  async remove(id: number): Promise<void> {
    await sportsRequest<void>(`${this.endpoint}/${id}`, { method: "DELETE" });
  }
}
