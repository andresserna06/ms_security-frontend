import { PaymentMethod, PaymentMethodPayload } from "../../models/PaymentMethod";

export interface IPaymentMethodService {
  getAll(): Promise<PaymentMethod[]>;
  getById(id: number): Promise<PaymentMethod>;
  create(payload: PaymentMethodPayload): Promise<PaymentMethod>;
  remove(id: number): Promise<void>;
}
