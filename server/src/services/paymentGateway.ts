import crypto from 'crypto';
import { env } from '../config/env.ts';
import { logger } from '../config/logger.ts';
import { AppError } from '../middleware/errorHandler.ts';

const API = 'https://api.razorpay.com/v1';

export const onlinePaymentsEnabled = () => env.integrations.paymentsConfigured;

interface GatewayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new AppError(502, 'PAYMENT_GATEWAY_ERROR', 'The payment service could not be reached.');
  }
  if (!res.ok) {
    logger.error({ status: res.status, path: path.split('/')[1] }, 'Razorpay request failed');
    throw new AppError(502, 'PAYMENT_GATEWAY_ERROR', 'The payment service returned an error.');
  }
  return (await res.json()) as T;
}

function hmacMatches(payload: string | Buffer, secret: string, signature: string): boolean {
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(payload).digest('hex'));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export async function createOrder(amountPaise: number, receipt: string): Promise<string> {
  const order = await call<{ id: string }>('POST', '/orders', { amount: amountPaise, currency: 'INR', receipt });
  return order.id;
}

export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean {
  return hmacMatches(`${orderId}|${paymentId}`, env.RAZORPAY_KEY_SECRET, signature);
}

export function webhookSignatureValid(rawBody: Buffer, signature: string): boolean {
  return Boolean(env.RAZORPAY_WEBHOOK_SECRET) && hmacMatches(rawBody, env.RAZORPAY_WEBHOOK_SECRET, signature);
}

/** Asks Razorpay itself whether the money was received for this order and amount. */
export async function paymentIsCaptured(orderId: string, paymentId: string, amountPaise: number): Promise<boolean> {
  const path = `/payments/${encodeURIComponent(paymentId)}`;
  let payment = await call<GatewayPayment>('GET', path);
  const matches = payment.order_id === orderId && payment.amount === amountPaise && payment.currency === 'INR';
  if (matches && payment.status === 'authorized') {
    payment = await call<GatewayPayment>('POST', `${path}/capture`, { amount: amountPaise, currency: 'INR' });
  }
  return matches && payment.status === 'captured';
}
