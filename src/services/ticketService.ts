import { PaymentStatusResponse, Ticket, TicketCreatePayload, TicketPurchaseResponse } from "../models/Ticket";
import { ITicketService } from "./interfaces/ITicketService";
import { sportsRequest } from "./sportsHttp";

function toTicket(raw: any): Ticket {
  const data = raw ?? {};
  return {
    id: Number(data.id),
    fanId: Number(data.fanId ?? data.fan_id),
    matchId: Number(data.matchId ?? data.match_id),
    seatingZoneId: Number(data.seatingZoneId ?? data.seating_zone_id),
    fanPaymentMethodId: Number(data.fanPaymentMethodId ?? data.fan_payment_method_id),
    price: data.price === null || data.price === undefined ? null : Number(data.price),
    status: data.status ?? "PENDING",
    paymentGateway: data.paymentGateway ?? data.payment_gateway ?? null,
    paymentReference: data.paymentReference ?? data.payment_reference ?? null,
    epaycoRefPayco: data.epaycoRefPayco ?? data.epayco_ref_payco ?? null,
    paymentTransactionId: data.paymentTransactionId ?? data.payment_transaction_id ?? null,
    paymentResponseCode: data.paymentResponseCode ?? data.payment_response_code ?? null,
    paymentConfirmedByEpayco:
      data.paymentConfirmedByEpayco ?? data.payment_confirmed_by_epayco ?? null,
    paymentConfirmedAt: data.paymentConfirmedAt ?? data.payment_confirmed_at ?? null,
    paidAt: data.paidAt ?? data.paid_at ?? null,
    purchasedAt: data.purchasedAt ?? data.purchased_at ?? null,
  };
}

function toPaymentStatus(raw: any): PaymentStatusResponse {
  const data = raw ?? {};
  return {
    reference: String(data.reference ?? ""),
    ticketId:
      data.ticketId === null || data.ticketId === undefined ? null : Number(data.ticketId),
    status: String(data.status ?? "PENDING"),
    amount: data.amount === null || data.amount === undefined ? null : Number(data.amount),
    currency: data.currency ?? null,
    gateway: data.gateway ?? null,
    epaycoRefPayco: data.epaycoRefPayco ?? data.epayco_ref_payco ?? null,
    paymentTransactionId: data.paymentTransactionId ?? data.payment_transaction_id ?? null,
    paymentResponseCode: data.paymentResponseCode ?? data.payment_response_code ?? null,
    paymentConfirmedByEpayco:
      data.paymentConfirmedByEpayco ?? data.payment_confirmed_by_epayco ?? null,
    paymentConfirmedAt: data.paymentConfirmedAt ?? data.payment_confirmed_at ?? null,
    paidAt: data.paidAt ?? data.paid_at ?? null,
  };
}

export class TicketService implements ITicketService {
  async create(payload: TicketCreatePayload): Promise<TicketPurchaseResponse> {
    const data = await sportsRequest<any>("/tickets", {
      method: "POST",
      body: JSON.stringify({
        fanId: Number(payload.fanId),
        matchId: Number(payload.matchId),
        seatingZoneId: Number(payload.seatingZoneId),
        fanPaymentMethodId: Number(payload.fanPaymentMethodId),
      }),
    });
    return {
      ticket: toTicket(data?.ticket ?? {}),
      payment: data?.payment ?? {},
    };
  }

  async getByFan(fanId: number): Promise<Ticket[]> {
    const data = await sportsRequest<any[]>(`/fans/${Number(fanId)}/tickets`);
    return Array.isArray(data) ? data.map(toTicket) : [];
  }

  async getPaymentStatus(reference: string): Promise<PaymentStatusResponse> {
    const encoded = encodeURIComponent(reference);
    const data = await sportsRequest<any>(`/payments/status/${encoded}`);
    return toPaymentStatus(data);
  }
}
