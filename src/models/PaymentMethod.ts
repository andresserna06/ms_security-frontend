export enum PaymentMethodType {
  CARD = "CARD",
  PSE = "PSE",
}

export interface PaymentMethodPayload {
  type: PaymentMethodType;
}

export class PaymentMethod {
  id!: number;
  type!: PaymentMethodType;

  constructor(data?: Partial<PaymentMethod>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}
