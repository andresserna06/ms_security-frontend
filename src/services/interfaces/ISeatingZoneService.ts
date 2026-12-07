import {
  SeatingZone,
  SeatingZonePayload,
  SeatingZoneQueryFilters,
} from "../../models/SeatingZone";

export interface ISeatingZoneService {
  getAll(filters?: SeatingZoneQueryFilters): Promise<SeatingZone[]>;
  getByVenue(
    venueId: number,
    filters?: { active?: boolean; all?: boolean },
  ): Promise<SeatingZone[]>;
  getById(id: number): Promise<SeatingZone>;
  create(payload: SeatingZonePayload): Promise<SeatingZone>;
  update(id: number, payload: SeatingZonePayload): Promise<SeatingZone>;
  activate(id: number): Promise<SeatingZone>;
  deactivate(id: number): Promise<SeatingZone>;
  remove(id: number): Promise<void>;
}
