import { FanTeam, ListFanTeamsFilters } from "../../models/FanTeam";

export interface IFanTeamService {
  getAll(filters?: ListFanTeamsFilters): Promise<FanTeam[]>;
  getTeamsByFan(fanId: number): Promise<FanTeam[]>;
  getFansByTeam(teamId: number): Promise<FanTeam[]>;
  followTeam(fanId: number, teamId: number): Promise<FanTeam>;
  unfollowTeam(fanId: number, teamId: number): Promise<void>;
  removeById(id: number): Promise<void>;
}
