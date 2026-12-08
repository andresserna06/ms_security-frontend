import {
  ListSubVenuesFilters,
  ListVenuesFilters,
  Venue,
  VenuePayload,
} from "../models/Venue";
import { IVenueService } from "./interfaces/IVenueService";
import { sportsRequest } from "./sportsHttp";

function buildVenuesQuery(filters?: ListVenuesFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.all) params.set("all", "true");
  if (filters.active !== undefined) params.set("active", String(filters.active));
  if (filters.name?.trim()) params.set("name", filters.name.trim());
  if (filters.city?.trim()) params.set("city", filters.city.trim());
  if (
    filters.parentVenueId !== undefined &&
    Number.isInteger(filters.parentVenueId)
  ) {
    params.set("parentVenueId", String(filters.parentVenueId));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function buildSubVenuesQuery(filters?: ListSubVenuesFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.all) params.set("all", "true");
  if (filters.active !== undefined) params.set("active", String(filters.active));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function sanitizeVenuePayload(payload: VenuePayload): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: payload.name.trim(),
    city: payload.city.trim(),
  };

  if (payload.address !== undefined) {
    const trimmed = (payload.address ?? "").toString().trim();
    if (trimmed) body.address = trimmed;
  }

  if (payload.capacity !== undefined && payload.capacity !== null && !Number.isNaN(Number(payload.capacity))) {
    body.capacity = Number(payload.capacity);
  }

  if (payload.active !== undefined) {
    body.active = Boolean(payload.active);
  }

  if (payload.parentVenueId !== undefined) {
    body.parentVenueId =
      payload.parentVenueId === null ? null : Number(payload.parentVenueId);
  }

  return body;
}

export class VenueService implements IVenueService {
  async getAll(filters?: ListVenuesFilters): Promise<Venue[]> {
    const data = await sportsRequest<Venue[]>(
      `/venues${buildVenuesQuery(filters)}`,
    );
    return Array.isArray(data) ? data.map((v) => new Venue(v)) : [];
  }

  async getById(id: number): Promise<Venue> {
    const data = await sportsRequest<Venue>(`/venues/${id}`);
    return new Venue(data);
  }

  async getSubVenues(
    id: number,
    filters?: ListSubVenuesFilters,
  ): Promise<Venue[]> {
    const data = await sportsRequest<Venue[]>(
      `/venues/${id}/subvenues${buildSubVenuesQuery(filters)}`,
    );
    return Array.isArray(data) ? data.map((v) => new Venue(v)) : [];
  }

  async create(payload: VenuePayload): Promise<Venue> {
    const data = await sportsRequest<Venue>("/venues", {
      method: "POST",
      body: JSON.stringify(sanitizeVenuePayload(payload)),
    });
    return new Venue(data);
  }

  async update(id: number, payload: VenuePayload): Promise<Venue> {
    const data = await sportsRequest<Venue>(`/venues/${id}`, {
      method: "PUT",
      body: JSON.stringify(sanitizeVenuePayload(payload)),
    });
    return new Venue(data);
  }

  async activate(id: number): Promise<Venue> {
    const data = await sportsRequest<Venue>(`/venues/${id}/activate`, {
      method: "PATCH",
    });
    return new Venue(data);
  }

  async deactivate(id: number): Promise<Venue> {
    const data = await sportsRequest<Venue>(`/venues/${id}/deactivate`, {
      method: "PATCH",
    });
    return new Venue(data);
  }

  async remove(id: number): Promise<void> {
    await sportsRequest<void>(`/venues/${id}`, {
      method: "DELETE",
    });
  }
}
