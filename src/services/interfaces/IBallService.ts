import { Ball, BallPayload } from "../../models/Ball";

export interface IBallService {
  getAll(): Promise<Ball[]>;
  create(payload: BallPayload): Promise<Ball>;
  update(id: number, payload: BallPayload): Promise<Ball>;
}
