import { Ball, BallPayload } from "../models/Ball";
import { IBallService } from "./interfaces/IBallService";
import { sportsRequest } from "./sportsHttp";

export class BallService implements IBallService {
  async getAll(): Promise<Ball[]> {
    const data = await sportsRequest<Ball[]>("/balls");
    return Array.isArray(data) ? data.map((b) => new Ball(b)) : [];
  }

  async create(payload: BallPayload): Promise<Ball> {
    const data = await sportsRequest<Ball>("/balls", {
      method: "POST",
      body: JSON.stringify({
        matchId: Number(payload.matchId),
        serialNumber: payload.serialNumber.trim(),
      }),
    });
    return new Ball(data);
  }

  async update(id: number, payload: BallPayload): Promise<Ball> {
    const data = await sportsRequest<Ball>(`/balls/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        matchId: Number(payload.matchId),
        serialNumber: payload.serialNumber.trim(),
      }),
    });
    return new Ball(data);
  }
}
