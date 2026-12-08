import { Fan } from "../models/FanTeam";
import { IFanService } from "./interfaces/IFanService";
import { SportsApiError, sportsRequest } from "./sportsHttp";

const FAN_ROLE_NAMES = new Set([
  "AFICIONADO",
  "FAN",
  "ROLE_AFICIONADO",
  "ROLE_FAN",
]);

export function isFanRoleName(roleName?: string | null): boolean {
  if (!roleName) return false;
  return FAN_ROLE_NAMES.has(roleName.trim().toUpperCase());
}

export async function registerFan(userId: number): Promise<void> {
  try {
    await sportsRequest<unknown>("/fans", {
      method: "POST",
      body: JSON.stringify({ userId: Number(userId) }),
    });
  } catch (error) {
    if (error instanceof SportsApiError && error.status === 409) {
      return;
    }
    throw error;
  }
}

export class FanService implements IFanService {
  async getAll(): Promise<Fan[]> {
    const data = await sportsRequest<Fan[]>("/fans");
    return Array.isArray(data) ? data.map((f) => new Fan(f)) : [];
  }

  async getByUserId(userId: number): Promise<Fan | null> {
    const fans = await this.getAll();
    return fans.find((fan) => Number(fan.userId) === Number(userId)) ?? null;
  }

  async register(userId: number): Promise<void> {
    await registerFan(userId);
  }
}
