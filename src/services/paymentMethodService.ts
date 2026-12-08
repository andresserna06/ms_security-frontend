import { PaymentMethod, PaymentMethodPayload } from "../models/PaymentMethod";
import { IPaymentMethodService } from "./interfaces/IPaymentMethodService";
import { sportsRequest } from "./sportsHttp";

export class PaymentMethodService implements IPaymentMethodService {
  private readonly endpoint = "/payment-methods";

  async getAll(): Promise<PaymentMethod[]> {
    const data = await sportsRequest<PaymentMethod[]>(this.endpoint);
    return Array.isArray(data) ? data.map((item) => new PaymentMethod(item)) : [];
  }

  async getById(id: number): Promise<PaymentMethod> {
    const data = await sportsRequest<PaymentMethod>(`${this.endpoint}/${id}`);
    return new PaymentMethod(data);
  }

  async create(payload: PaymentMethodPayload): Promise<PaymentMethod> {
    const data = await sportsRequest<PaymentMethod>(this.endpoint, {
      method: "POST",
      body: JSON.stringify({ type: payload.type }),
    });
    return new PaymentMethod(data);
  }

  async remove(id: number): Promise<void> {
    await sportsRequest<void>(`${this.endpoint}/${id}`, { method: "DELETE" });
  }
}
