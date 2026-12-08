import type { Socket } from "socket.io-client";
import { MatchBoard, PositionUpdate } from "../../models/MatchBoard";

export interface IMatchTrackingService {
  getBoard(matchId: number): Promise<MatchBoard>;
  getLatestPositions(matchId: number): Promise<PositionUpdate[]>;
  createTrackingSocket(): Socket;
}
