import api from "./axios";

export type PaymentMethodApi = "Card" | "ApplePay" | "GooglePay";

export interface ProcessPaymentRequest {
  tripId: string;
  wagonNumber: number;
  seats: number[];
  amount: number;
  currency?: string;
  paymentMethod: PaymentMethodApi;
  cardNumber: string;
}

export interface ProcessPaymentResponse {
  transactionId?: string;
  refundTransactionId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  maskedCardNumber?: string;
  message?: string;
}

export interface RefundPaymentRequest {
  transactionId: string;
  reason?: string;
}

function normalizePaymentResponse(raw: unknown): ProcessPaymentResponse {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  const str = (...keys: string[]) => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return undefined;
  };

  const num = (...keys: string[]) => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "number" && Number.isFinite(v)) return v;
    }
    return undefined;
  };

  return {
    transactionId: str("transactionId", "TransactionId"),
    refundTransactionId: str("refundTransactionId", "RefundTransactionId"),
    status: str("status", "Status"),
    amount: num("amount", "Amount"),
    currency: str("currency", "Currency"),
    maskedCardNumber: str("maskedCardNumber", "MaskedCardNumber"),
    message: str("message", "Message"),
  };
}

export async function processPayment(
  request: ProcessPaymentRequest
): Promise<ProcessPaymentResponse> {
  const { data } = await api.post<unknown>("/api/payment/process", request);
  return normalizePaymentResponse(data);
}

export async function refundPayment(
  request: RefundPaymentRequest
): Promise<ProcessPaymentResponse> {
  const { data } = await api.post<unknown>("/api/payment/refund", {
    ...request,
    transactionId: request.transactionId.trim().toUpperCase(),
  });
  return normalizePaymentResponse(data);
}

export async function getTransactionStatus(
  transactionId: string
): Promise<ProcessPaymentResponse> {
  const normalizedId = encodeURIComponent(transactionId.trim().toUpperCase());
  const { data } = await api.get<unknown>(`/api/payment/${normalizedId}`);
  return normalizePaymentResponse(data);
}

export async function getMyPayments(): Promise<ProcessPaymentResponse[]> {
  const { data } = await api.get<unknown>("/api/payment/my");
  if (Array.isArray(data)) return data.map(normalizePaymentResponse);

  const obj = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const list = obj.items ?? obj.payments ?? obj.data;
  return Array.isArray(list) ? list.map(normalizePaymentResponse) : [];
}
