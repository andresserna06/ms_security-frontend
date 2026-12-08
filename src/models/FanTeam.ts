export { Fan } from "./Fan";

export interface FanTeamTeamSummary {
  id: number;
  name: string;
  city?: string;
  active: boolean;
  logo?: string | null;
}

export class FanTeam {
  id!: number;
  fanId!: number;
  teamId!: number;
  fan?: import("./Fan").Fan;
  team?: FanTeamTeamSummary;

  constructor(data?: Partial<FanTeam>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

export interface ListFanTeamsFilters {
  fanId?: number;
  teamId?: number;
}
