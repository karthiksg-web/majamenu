import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import type {
  OrderPaymentMethod,
  OrderPaymentStatus,
  OrderRecord,
  OrderStatus,
  PrintableOrderItem,
  PrintableTicket,
} from '@/types';

export function generateOrderNumber(): string {
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const num = ((bytes[0] << 8) | bytes[1]) % 9000 + 1000;
  return `ORD-${num}`;
}

export function calculateOrderTotals(
  items: PrintableOrderItem[],
  taxPercent = 0,
  discountAmount = 0
): { subtotal: number; taxAmount: number; total: number } {
  const subtotal = Math.round(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0) * 100) / 100;
  const safeDiscount = Math.max(0, Math.min(subtotal, Number(discountAmount) || 0));
  const taxable = Math.max(0, subtotal - safeDiscount);
  const safeTaxPct = Math.max(0, Number(taxPercent) || 0);
  const taxAmount = Math.round(((taxable * safeTaxPct) / 100) * 100) / 100;
  const total = Math.round((taxable + taxAmount) * 100) / 100;
  return { subtotal, taxAmount, total };
}

export function orderToPrintableTicket(order: OrderRecord): PrintableTicket {
  return {
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    tableLabel: order.tableLabel,
    customerName: order.customerName,
    createdAt: order.createdAt,
    items: order.items,
    taxPercent: order.taxPercent,
    discountAmount: order.discountAmount,
    notes: order.notes,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
  };
}

export interface CreateOrderInput {
  restaurantId: string;
  orderType: 'Dine-In' | 'Takeaway' | 'Counter';
  tableLabel?: string;
  customerName?: string;
  notes?: string;
  items: PrintableOrderItem[];
  taxPercent: number;
  discountAmount: number;
  createdByUid: string;
  createdByName: string;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderRecord> {
  if (input.items.length === 0) {
    throw new Error('Add at least one dish before placing the order.');
  }
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'orders'));
  const now = Date.now();
  const { subtotal, total } = calculateOrderTotals(
    input.items,
    input.taxPercent,
    input.discountAmount
  );

  const record: OrderRecord = {
    id: ref.id,
    restaurantId: input.restaurantId,
    orderNumber: generateOrderNumber(),
    orderType: input.orderType,
    tableLabel: input.tableLabel?.trim() || undefined,
    customerName: input.customerName?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    items: input.items,
    subtotal,
    taxPercent: Math.max(0, Number(input.taxPercent) || 0),
    discountAmount: Math.max(0, Number(input.discountAmount) || 0),
    total,
    source: 'staff',
    status: 'new',
    paymentMethod: 'counter',
    paymentStatus: 'unpaid',
    printedPrinters: [],
    createdByUid: input.createdByUid,
    createdByName: input.createdByName,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(ref, record);
  return record;
}

export interface SubmitCustomerQrOrderInput {
  restaurantId: string;
  orderType: 'Dine-In' | 'Takeaway';
  tableLabel?: string;
  customerName?: string;
  notes?: string;
  items: PrintableOrderItem[];
  taxPercent: number;
  paymentMethod: OrderPaymentMethod;
  upiTimeoutMinutes?: number;
}

/**
 * Submits a customer QR table order with status `pending` and paymentStatus `unpaid`
 * (enforced server-side by Firestore Security Rules — owner/staff must approve before KOT prints).
 */
export async function submitCustomerQrOrder(
  input: SubmitCustomerQrOrderInput
): Promise<OrderRecord> {
  if (input.items.length === 0) {
    throw new Error('Your cart is empty. Please add at least one dish.');
  }
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'orders'));
  const now = Date.now();
  const { subtotal, total } = calculateOrderTotals(input.items, input.taxPercent, 0);

  const timeoutMins = Math.max(1, Math.min(60, Math.round(input.upiTimeoutMinutes ?? 5)));
  const paymentExpiresAt =
    input.paymentMethod === 'upi' ? now + timeoutMins * 60_000 : undefined;

  const record: OrderRecord = {
    id: ref.id,
    restaurantId: input.restaurantId,
    orderNumber: generateOrderNumber(),
    source: 'customer_qr',
    orderType: input.orderType,
    tableLabel: input.tableLabel?.trim() || undefined,
    customerName: input.customerName?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    items: input.items,
    subtotal,
    taxPercent: Math.max(0, Number(input.taxPercent) || 0),
    discountAmount: 0,
    total,
    status: 'pending',
    paymentMethod: input.paymentMethod,
    paymentStatus: 'unpaid',
    paymentExpiresAt,
    printedPrinters: [],
    createdByUid: 'customer_qr',
    createdByName: input.customerName?.trim() || 'QR Guest',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(ref, record);
  return record;
}

export function subscribeRestaurantOrders(
  restaurantId: string,
  onOrders: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const db = getFirebaseDb();
  const q = query(
    collection(db, 'orders'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onOrders(snap.docs.map((d) => d.data() as OrderRecord));
    },
    (err) => onError?.(err)
  );
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: OrderPaymentStatus,
  paymentMethod?: OrderPaymentMethod
): Promise<void> {
  const db = getFirebaseDb();
  const updates: Record<string, unknown> = {
    paymentStatus,
    updatedAt: Date.now(),
  };
  if (paymentMethod) updates.paymentMethod = paymentMethod;
  await updateDoc(doc(db, 'orders', orderId), updates);
}

export async function fetchRestaurantOrders(restaurantId: string): Promise<OrderRecord[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, 'orders'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as OrderRecord);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'orders', orderId), {
    status,
    updatedAt: Date.now(),
  });
}

export async function recordOrderPrintedPrinters(
  orderId: string,
  printedPrinters: string[]
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'orders', orderId), {
    printedPrinters,
    updatedAt: Date.now(),
  });
}
