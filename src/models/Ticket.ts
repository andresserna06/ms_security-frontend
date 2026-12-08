export type TicketStatus = "PENDING" | "PAID" | "REJECTED" | "FAILED" | "CANCELLED";

export interface Ticket {
  id: number;
  fanId: number;
  matchId: number;
  seatingZoneId: number;
  fanPaymentMethodId: number;
  price: number | null;
  status: TicketStatus | string;
  paymentGateway?: string | null;
  paymentReference?: string | null;
  epaycoRefPayco?: string | null;
  paymentTransactionId?: string | null;
  paymentResponseCode?: string | null;
  paymentConfirmedByEpayco?: boolean | null;
  paymentConfirmedAt?: string | null;
  paidAt?: string | null;
  purchasedAt?: string | null;
}

export interface TicketCreatePayload {
  fanId: number;
  matchId: number;
  seatingZoneId: number;
  fanPaymentMethodId: number;
}

export interface EpaycoCheckoutConfig {
  key?: string;
  test?: string | boolean;
  name?: string;
  description?: string;
  invoice?: string;
  currency?: string;
  amount?: string | number;
  tax_base?: string | number;
  tax?: string | number;
  country?: string;
  lang?: string;
  external?: string;
  response?: string;
  confirmation?: string;
  extra1?: string;
  extra2?: string;
  extra3?: string;
  [key: string]: unknown;
}

export interface PaymentInfo {
  gateway?: string | null;
  reference?: string | null;
  status?: string | null;
  checkoutUrl?: string | null;
  raw?: {
    checkout?: EpaycoCheckoutConfig;
    [key: string]: unknown;
  } | null;
}

export interface TicketPurchaseResponse {
  ticket: Ticket;
  payment: PaymentInfo;
}

export interface PaymentStatusResponse {
  reference: string;
  ticketId?: number | null;
  status: string;
  amount?: number | null;
  currency?: string | null;
  gateway?: string | null;
  epaycoRefPayco?: string | null;
  paymentTransactionId?: string | null;
  paymentResponseCode?: string | null;
  paymentConfirmedByEpayco?: boolean | null;
  paymentConfirmedAt?: string | null;
  paidAt?: string | null;
}
