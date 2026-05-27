import type { DatabaseAdapter } from "../adapter";
import { newId } from "../../cloud/id";

export type OrderStatus = "pending" | "paid" | "failed" | "closed";

export interface PaymentOrderRow {
  id: string;
  user_id: string;
  plan_id: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  provider: string;
  provider_transaction_id: string | null;
  created_at: string;
  paid_at: string | null;
  raw_notify: string | null;
}

export async function createPaymentOrder(
  db: DatabaseAdapter,
  input: { userId: string; planId: string; amountCents: number }
): Promise<PaymentOrderRow> {
  const id = newId("order");
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO payment_orders (id, user_id, plan_id, amount, currency, status, provider, created_at)
     VALUES (?, ?, ?, ?, 'CNY', 'pending', 'wechat', ?)`,
    id,
    input.userId,
    input.planId,
    input.amountCents,
    now
  );
  return (await getOrderById(db, id))!;
}

export async function getOrderById(
  db: DatabaseAdapter,
  orderId: string
): Promise<PaymentOrderRow | null> {
  return db.first<PaymentOrderRow>(`SELECT * FROM payment_orders WHERE id = ?`, orderId);
}

export async function setOrderPrepayId(
  db: DatabaseAdapter,
  orderId: string,
  prepayId: string
): Promise<void> {
  await db.run(
    `UPDATE payment_orders SET provider_transaction_id = ? WHERE id = ? AND status = 'pending'`,
    prepayId,
    orderId
  );
}

export async function getSubscriptionByPaymentOrderId(
  db: DatabaseAdapter,
  paymentOrderId: string
): Promise<{
  id: string;
  plan_id: string;
  started_at: string;
  expires_at: string;
  status: string;
} | null> {
  return db.first(
    `SELECT id, plan_id, started_at, expires_at, status FROM subscriptions WHERE payment_order_id = ?`,
    paymentOrderId
  );
}

export async function markOrderPaid(
  db: DatabaseAdapter,
  orderId: string,
  providerTransactionId: string,
  rawNotify: string
): Promise<void> {
  const now = new Date().toISOString();
  await db.run(
    `UPDATE payment_orders SET status = 'paid', provider_transaction_id = ?, paid_at = ?, raw_notify = ?
     WHERE id = ? AND status = 'pending'`,
    providerTransactionId,
    now,
    rawNotify,
    orderId
  );
}

export async function createSubscription(
  db: DatabaseAdapter,
  input: {
    userId: string;
    planId: string;
    startedAt: string;
    expiresAt: string;
    paymentOrderId: string;
  }
): Promise<string> {
  const id = newId("sub");
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO subscriptions (id, user_id, plan_id, started_at, expires_at, status, payment_order_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
    id,
    input.userId,
    input.planId,
    input.startedAt,
    input.expiresAt,
    input.paymentOrderId,
    now,
    now
  );
  return id;
}
