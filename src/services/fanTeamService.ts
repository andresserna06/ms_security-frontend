import { FanTeam, ListFanTeamsFilters } from "../models/FanTeam";
import { IFanTeamService } from "./interfaces/IFanTeamService";
import { sportsRequest } from "./sportsHttp";

function buildQuery(filters?: ListFanTeamsFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.fanId !== undefined) {
    params.set("fanId", String(filters.fanId));
  }
  if (filters.teamId !== undefined) {
    params.set("teamId", String(filters.teamId));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export class FanTeamService implements IFanTeamService {
  async getAll(filters?: ListFanTeamsFilters): Promise<FanTeam[]> {
    const data = await sportsRequest<FanTeam[]>(
      `/fan-teams${buildQuery(filters)}`,
    );
    return Array.isArray(data) ? data.map((ft) => new FanTeam(ft)) : [];
  }

  async getTeamsByFan(fanId: number): Promise<FanTeam[]> {
    const data = await sportsRequest<FanTeam[]>(`/fans/${fanId}/teams`);
    return Array.isArray(data) ? data.map((ft) => new FanTeam(ft)) : [];
  }

  async getFansByTeam(teamId: number): Promise<FanTeam[]> {
    const data = await sportsRequest<FanTeam[]>(`/teams/${teamId}/fans`);
    return Array.isArray(data) ? data.map((ft) => new FanTeam(ft)) : [];
  }

  async followTeam(fanId: number, teamId: number): Promise<FanTeam> {
    const data = await sportsRequest<FanTeam>(
      `/fans/${fanId}/teams/${teamId}`,
      { method: "POST" },
    );
    return new FanTeam(data);
  }

  async unfollowTeam(fanId: number, teamId: number): Promise<void> {
    await sportsRequest<void>(`/fans/${fanId}/teams/${teamId}`, {
      method: "DELETE",
    });
  }

  async removeById(id: number): Promise<void> {
    await sportsRequest<void>(`/fan-teams/${id}`, {
      method: "DELETE",
    });
  }
}
