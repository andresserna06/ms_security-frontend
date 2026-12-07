import { Fan } from "../../models/FanTeam";

export interface IFanService {
  getAll(): Promise<Fan[]>;
  register(userId: number): Promise<void>;
}
