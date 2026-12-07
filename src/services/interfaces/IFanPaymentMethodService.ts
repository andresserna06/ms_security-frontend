import { FanPaymentMethod, FanPaymentMethodPayload } from "../../models/FanPaymentMethod";

export interface IFanPaymentMethodService {
  getAll(fanId?: number): Promise<FanPaymentMethod[]>;
  getByFan(fanId: number): Promise<FanPaymentMethod[]>;
  getById(id: number): Promise<FanPaymentMethod>;
  create(payload: FanPaymentMethodPayload): Promise<FanPaymentMethod>;
  update(id: number, payload: FanPaymentMethodPayload): Promise<FanPaymentMethod>;
  deactivate(id: number): Promise<FanPaymentMethod>;
  remove(id: number): Promise<void>;
}
