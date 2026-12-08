export class Ball {
  id!: number;
  matchId!: number;
  serialNumber!: string;

  constructor(data?: Partial<Ball>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

export interface BallPayload {
  matchId: number;
  serialNumber: string;
}
