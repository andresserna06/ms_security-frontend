import { PaymentMethodType } from "./PaymentMethod";

export interface FanPaymentMethodPayload {
  fanId: number;
  paymentMethodId: number;
  alias: string;
  reference: string;
  active?: boolean;
}

export class FanPaymentMethod {
  id!: number;
  fanId!: number;
  paymentMethodId!: number;
  alias!: string;
  reference!: string;
  active!: boolean;
  paymentMethod?: { id: number; type: PaymentMethodType };
  fan?: { id: number; userId?: number; active?: boolean };

  constructor(
    data?: Partial<FanPaymentMethod> & {
      fan_id?: number | string;
      payment_method_id?: number | string;
      paymentMethod?: { id?: number; type?: PaymentMethodType } | null;
      fan?: { id?: number; userId?: number; active?: boolean } | null;
    },
  ) {
    if (data) {
      Object.assign(this, data);

      const rawFanId = data.fanId ?? data.fan_id ?? data.fan?.id;
      if (rawFanId !== undefined && rawFanId !== null && rawFanId !== ("" as unknown)) {
        this.fanId = Number(rawFanId);
      }

      const rawPmId = data.paymentMethodId ?? data.payment_method_id ?? data.paymentMethod?.id;
      if (rawPmId !== undefined && rawPmId !== null && rawPmId !== ("" as unknown)) {
        this.paymentMethodId = Number(rawPmId);
      }

      this.alias = data.alias ?? "";
      this.reference = data.reference ?? "";
      this.active = data.active === undefined ? true : Boolean(data.active);

      if (data.paymentMethod?.id !== undefined && data.paymentMethod?.type) {
        this.paymentMethod = { id: Number(data.paymentMethod.id), type: data.paymentMethod.type };
      }
      if (data.fan?.id !== undefined) {
        this.fan = {
          id: Number(data.fan.id),
          userId: data.fan.userId !== undefined ? Number(data.fan.userId) : undefined,
          active: data.fan.active,
        };
      }
    }
  }
}
