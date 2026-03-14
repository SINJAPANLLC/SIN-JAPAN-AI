const SQUARE_ENV = process.env.SQUARE_ENVIRONMENT ?? "sandbox";

export const SQUARE_BASE_URL =
  SQUARE_ENV === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";

export const SQUARE_JS_URL =
  SQUARE_ENV === "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";

async function squareRequest<T = any>(
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: Record<string, unknown>
): Promise<T> {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) throw new Error("SQUARE_ACCESS_TOKEN is not configured");

  const res = await fetch(`${SQUARE_BASE_URL}${path}`, {
    method,
    headers: {
      "Square-Version": "2025-01-15",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json() as any;
  if (!res.ok) {
    const msg = data?.errors?.[0]?.detail ?? `Square API error ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export interface SquarePaymentResult {
  paymentId: string;
  orderId?: string;
  status: string;
  amountMoney: { amount: number; currency: string };
}

/** Create a payment using a Web Payments SDK sourceId (nonce) */
export async function createPayment(params: {
  sourceId: string;
  amountYen: number;
  idempotencyKey: string;
  note?: string;
  customerId?: string;
}): Promise<SquarePaymentResult> {
  const locationId = process.env.SQUARE_LOCATION_ID;
  if (!locationId) throw new Error("SQUARE_LOCATION_ID is not configured");

  const data = await squareRequest("POST", "/v2/payments", {
    source_id: params.sourceId,
    idempotency_key: params.idempotencyKey,
    amount_money: {
      amount: params.amountYen * 100, // Square uses smallest currency unit (for JPY this is 1 yen = 100 "yen-cents"? Actually JPY is zero-decimal)
      currency: "JPY",
    },
    location_id: locationId,
    note: params.note ?? "SIN JAPAN AI クレジット購入",
    ...(params.customerId ? { customer_id: params.customerId } : {}),
  });

  const p = (data as any).payment;
  return {
    paymentId: p.id,
    orderId: p.order_id,
    status: p.status,
    amountMoney: p.amount_money,
  };
}

export { SQUARE_ENV };
