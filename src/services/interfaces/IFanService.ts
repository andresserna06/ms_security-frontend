import { Fan } from "../../models/FanTeam";

export interface IFanService {
  getAll(): Promise<Fan[]>;
  getById(id: number): Promise<Fan>;
  getByUserId(userId: number): Promise<Fan | null>;
  register(userId: number): Promise<void>;
}
