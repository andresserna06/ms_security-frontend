export class Fan {
  id!: number;
  userId!: number;
  active!: boolean;

  constructor(data?: Partial<Fan>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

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
  fan?: Fan;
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
