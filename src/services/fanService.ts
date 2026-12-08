import { Fan } from "../models/FanTeam";
import { IFanService } from "./interfaces/IFanService";
import { SportsApiError, sportsRequest } from "./sportsHttp";

const FAN_ROLE_NAMES = new Set([
  "AFICIONADO",
  "FAN",
  "ROLE_AFICIONADO",
  "ROLE_FAN",
]);

const FAN_ID_STORAGE_PREFIX = "sportsFanIdByUser:";

function fanIdStorageKey(userId: number): string {
  return `${FAN_ID_STORAGE_PREFIX}${userId}`;
}

function readCachedFanId(userId: number): number | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(fanIdStorageKey(userId));
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function writeCachedFanId(userId: number, fanId: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(fanIdStorageKey(userId), String(fanId));
}

function clearCachedFanId(userId: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(fanIdStorageKey(userId));
}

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

  async getById(id: number): Promise<Fan> {
    const data = await sportsRequest<Fan>(`/fans/${Number(id)}`);
    return new Fan(data);
  }

  async getByUserId(userId: number): Promise<Fan | null> {
    const uid = Number(userId);
    if (!Number.isInteger(uid) || uid <= 0) return null;

    // 1) Endpoint puntual por usuario (no lista todos los fans).
    try {
      const data = await sportsRequest<Fan>(`/fans/by-user/${uid}`);
      const fan = data ? new Fan(data) : null;
      if (fan && Number.isInteger(fan.id) && fan.id > 0) {
        writeCachedFanId(uid, fan.id);
        return fan;
      }
      return null;
    } catch (error) {
      const status = error instanceof SportsApiError ? error.status : undefined;
      if (status === 404) {
        clearCachedFanId(uid);
        return null;
      }
      // otros errores: intentar cache local
    }

    // 2) Cache local (fanId conocido previamente para este usuario).
    const cachedFanId = readCachedFanId(uid);
    if (cachedFanId) {
      try {
        const fan = await this.getById(cachedFanId);
        if (fan && Number(fan.userId) === uid) {
          return fan;
        }
        clearCachedFanId(uid);
      } catch {
        clearCachedFanId(uid);
      }
    }

    // Sin endpoint y sin cache local: no llamar GET /fans (listado) porque AFICIONADO no tiene permiso.
    return null;
  }

  async register(userId: number): Promise<void> {
    await registerFan(userId);
  }
}
