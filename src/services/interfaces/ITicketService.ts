import { PaymentStatusResponse, Ticket, TicketCreatePayload, TicketPurchaseResponse } from "../../models/Ticket";

export interface ITicketService {
  create(payload: TicketCreatePayload): Promise<TicketPurchaseResponse>;
  getByFan(fanId: number): Promise<Ticket[]>;
  getPaymentStatus(reference: string): Promise<PaymentStatusResponse>;
}
