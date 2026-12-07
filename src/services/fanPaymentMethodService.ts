import {
  FanPaymentMethod,
  FanPaymentMethodPayload,
} from "../models/FanPaymentMethod";
import { IFanPaymentMethodService } from "./interfaces/IFanPaymentMethodService";
import { sportsRequest } from "./sportsHttp";

function sanitizePayload(payload: FanPaymentMethodPayload): FanPaymentMethodPayload {
  const body: FanPaymentMethodPayload = {
    fanId: Number(payload.fanId),
    paymentMethodId: Number(payload.paymentMethodId),
    alias: payload.alias.trim(),
    reference: payload.reference.trim(),
  };
  if (payload.active !== undefined) {
    body.active = Boolean(payload.active);
  }
  return body;
}

export class FanPaymentMethodService implements IFanPaymentMethodService {
  private readonly endpoint = "/fan-payment-methods";

  async getAll(fanId?: number): Promise<FanPaymentMethod[]> {
    const query = fanId !== undefined ? `?fanId=${Number(fanId)}` : "";
    const data = await sportsRequest<FanPaymentMethod[]>(`${this.endpoint}${query}`);
    return Array.isArray(data) ? data.map((item) => new FanPaymentMethod(item)) : [];
  }

  async getByFan(fanId: number): Promise<FanPaymentMethod[]> {
    const data = await sportsRequest<FanPaymentMethod[]>(`/fans/${Number(fanId)}/payment-methods`);
    return Array.isArray(data) ? data.map((item) => new FanPaymentMethod(item)) : [];
  }

  async getById(id: number): Promise<FanPaymentMethod> {
    const data = await sportsRequest<FanPaymentMethod>(`${this.endpoint}/${id}`);
    return new FanPaymentMethod(data);
  }

  async create(payload: FanPaymentMethodPayload): Promise<FanPaymentMethod> {
    const data = await sportsRequest<FanPaymentMethod>(this.endpoint, {
      method: "POST",
      body: JSON.stringify(sanitizePayload(payload)),
    });
    return new FanPaymentMethod(data);
  }

  async update(id: number, payload: FanPaymentMethodPayload): Promise<FanPaymentMethod> {
    const data = await sportsRequest<FanPaymentMethod>(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(sanitizePayload(payload)),
    });
    return new FanPaymentMethod(data);
  }

  async deactivate(id: number): Promise<FanPaymentMethod> {
    const data = await sportsRequest<FanPaymentMethod>(`${this.endpoint}/${id}/deactivate`, {
      method: "PATCH",
    });
    return new FanPaymentMethod(data);
  }

  async remove(id: number): Promise<void> {
    await sportsRequest<void>(`${this.endpoint}/${id}`, { method: "DELETE" });
  }
}
