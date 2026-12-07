export class Fan {
  id!: number;
  userId!: number;
  active!: boolean;

  constructor(data?: Partial<Fan> & { user_id?: number | string }) {
    if (data) {
      Object.assign(this, data);
      const rawUserId = data.userId ?? data.user_id;
      if (rawUserId !== undefined && rawUserId !== null && rawUserId !== ("" as unknown)) {
        this.userId = Number(rawUserId);
      }
      this.active = data.active === undefined ? true : Boolean(data.active);
    }
  }
}
