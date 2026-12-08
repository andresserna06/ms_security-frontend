import { io, Socket } from "socket.io-client";
import { MatchBoard, PositionUpdate } from "../models/MatchBoard";
import { IMatchTrackingService } from "./interfaces/IMatchTrackingService";
import { SPORTS_BASE_URL, sportsRequest } from "./sportsHttp";

export class MatchTrackingService implements IMatchTrackingService {
  async getBoard(matchId: number): Promise<MatchBoard> {
    const data = await sportsRequest<MatchBoard>(`/matches/${matchId}/board`);
    return {
      match: data.match,
      ball: data.ball ?? null,
      players: Array.isArray(data.players) ? data.players : [],
    };
  }

  async getLatestPositions(matchId: number): Promise<PositionUpdate[]> {
    const data = await sportsRequest<PositionUpdate[]>(
      `/matches/${matchId}/positions?latest=true`,
    );
    return Array.isArray(data) ? data : [];
  }

  createTrackingSocket(): Socket {
    const token = localStorage.getItem("accessToken");
    return io(`${SPORTS_BASE_URL}/tracking`, {
      transports: ["websocket", "polling"],
      auth: token ? { token } : undefined,
      autoConnect: true,
      reconnection: true,
    });
  }
}
