import { useEffect, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clock,
  Copy,
  Minus,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { calculateOrderTotals, submitCustomerQrOrder } from '@/services/orderService';
import { buildUpiAppLinks, isValidUpiId } from '@/lib/upi';
import { formatCurrency } from '@/lib/utils';
import type { OrderPaymentMethod, OrderRecord, PrintableOrderItem, Restaurant } from '@/types';

interface CustomerCartDrawerProps {
  open: boolean;
  onClose: () => void;
  restaurant: Restaurant;
  cart: PrintableOrderItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onUpdateNote: (index: number, note: string) => void;
  onClearCart: () => void;
}

export function CustomerCartDrawer({
  open,
  onClose,
  restaurant,
  cart,
  onUpdateQty,
  onUpdateNote,
  onClearCart,
}: CustomerCartDrawerProps) {
  const hasCounter = restaurant.payAtCounterEnabled !== false;
  const hasUpi = Boolean(restaurant.upiId && isValidUpiId(restaurant.upiId));
  const defaultMethod: OrderPaymentMethod = hasCounter ? 'counter' : 'upi';

  const [orderType, setOrderType] = useState<'Dine-In' | 'Takeaway'>('Dine-In');
  const [tableLabel, setTableLabel] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>(defaultMethod);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const timeoutMinutes = Math.max(1, Math.min(60, Math.round(restaurant.upiTimeoutMinutes ?? 5)));
  const totalWindowMs = timeoutMinutes * 60_000;
  const [timerExpiresAt, setTimerExpiresAt] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (!open || !placedOrder || placedOrder.paymentMethod !== 'upi' || !timerExpiresAt) return;
    setNowTs(Date.now());
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, placedOrder, timerExpiresAt]);

  const taxPercent = restaurant.defaultTaxPercent ?? 0;
  const totals = calculateOrderTotals(cart, taxPercent, 0);

  const handleClose = () => {
    setPlacedOrder(null);
    setTimerExpiresAt(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (orderType === 'Dine-In' && !tableLabel.trim()) {
      toast.error('Please enter your table number (e.g. Table 4).');
      return;
    }

    const effectiveMethod: OrderPaymentMethod =
      paymentMethod === 'upi' && hasUpi ? 'upi' : 'counter';

    setSubmitting(true);
    try {
      const order = await submitCustomerQrOrder({
        restaurantId: restaurant.id,
        orderType,
        tableLabel,
        customerName,
        notes: orderNote,
        items: cart,
        taxPercent,
        paymentMethod: effectiveMethod,
        upiTimeoutMinutes: timeoutMinutes,
      });
      setPlacedOrder(order);
      setTimerExpiresAt(
        order.paymentMethod === 'upi' ? order.paymentExpiresAt ?? Date.now() + totalWindowMs : null
      );
      setNowTs(Date.now());
      onClearCart();
      toast.success(`Order ${order.orderNumber} sent to ${restaurant.name}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const upiLinks =
      placedOrder.paymentMethod === 'upi' && hasUpi && restaurant.upiId
        ? buildUpiAppLinks({
            upiId: restaurant.upiId,
            payeeName: restaurant.upiPayeeName || restaurant.name,
            amount: placedOrder.total,
            orderNumber: placedOrder.orderNumber,
            currency: restaurant.currency,
          })
        : null;

    return (
      <Modal
        open={open}
        onClose={handleClose}
        title="Order Sent!"
        description={`Waiting for ${restaurant.name} staff to confirm & start preparing.`}
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Order Reference</p>
            <p className="font-display text-2xl font-bold text-slate-900">
              {placedOrder.orderNumber}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-brand-700">
              Total: {formatCurrency(placedOrder.total, restaurant.currency)}
            </p>
          </div>

          {upiLinks ? (() => {
            const remainingMs = timerExpiresAt ? Math.max(0, timerExpiresAt - nowTs) : totalWindowMs;
            const remainingSec = Math.ceil(remainingMs / 1000);
            const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
            const secs = String(remainingSec % 60).padStart(2, '0');
            const pct = Math.max(0, Math.min(100, (remainingMs / totalWindowMs) * 100));
            const isExpired = remainingMs <= 0;
            const isUrgent = !isExpired && remainingSec <= 60;

            return isExpired ? (
              <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <Clock className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-red-900">Payment Window Expired</p>
                <p className="text-xs text-red-700">
                  The {timeoutMinutes}-minute timer ended. Your order{' '}
                  <strong>{placedOrder.orderNumber}</strong> is still saved as pending — restart the
                  timer to pay via UPI now, or pay directly at the counter.
                </p>
                <Button
                  className="w-full"
                  onClick={() => {
                    const nextExpiry = Date.now() + totalWindowMs;
                    setTimerExpiresAt(nextExpiry);
                    setNowTs(Date.now());
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                  Restart {timeoutMinutes}-Min Timer
                </Button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-brand-900">
                    Pay {restaurant.upiPayeeName || restaurant.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs ${
                      isUrgent
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-brand-100 text-brand-800'
                    }`}
                    role="timer"
                    aria-live="polite"
                  >
                    <Clock className="h-3 w-3" />
                    {mins}:{secs}
                  </span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className={`h-full transition-all duration-1000 ${
                      isUrgent ? 'bg-amber-500' : 'bg-brand-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="inline-block rounded-xl border border-slate-200 bg-white p-3">
                  <QRCodeCanvas value={upiLinks.generic} size={172} level="M" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={upiLinks.phonepe}
                    className="flex h-10 items-center justify-center rounded-lg border border-purple-200 bg-purple-600 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-purple-700"
                  >
                    PhonePe
                  </a>
                  <a
                    href={upiLinks.gpay}
                    className="flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
                  >
                    Google Pay
                  </a>
                  <a
                    href={upiLinks.paytm}
                    className="flex h-10 items-center justify-center rounded-lg border border-sky-200 bg-sky-500 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-sky-600"
                  >
                    Paytm
                  </a>
                  <a
                    href={upiLinks.bhim}
                    className="flex h-10 items-center justify-center rounded-lg border border-orange-200 bg-orange-600 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-orange-700"
                  >
                    BHIM
                  </a>
                </div>

                <a href={upiLinks.generic} className="block">
                  <Button variant="outline" className="w-full" size="sm">
                    <Smartphone className="h-4 w-4" />
                    Other UPI App · {formatCurrency(placedOrder.total, restaurant.currency)}
                  </Button>
                </a>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      UPI ID
                    </p>
                    <p className="truncate font-mono text-xs font-semibold text-slate-800">
                      {restaurant.upiId}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (!restaurant.upiId) return;
                      void navigator.clipboard.writeText(restaurant.upiId);
                      toast.success('UPI ID copied!');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                </div>

                <p className="text-[11px] text-slate-500">
                  Complete payment before timer hits 00:00 (0% gateway fee).
                </p>
              </div>
            );
          })() : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <strong>Pay at Counter / Table</strong> when your bill arrives (Cash or Counter QR).
            </div>
          )}

          <Button variant="outline" className="w-full" onClick={handleClose}>
            Back to Menu
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Your Order"
      description={`Orders are reviewed by ${restaurant.name} before kitchen preparation.`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {cart.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Your cart is empty.</p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3">
              {cart.map((item, idx) => (
                <div key={`${item.name}-${item.portion ?? ''}-${idx}`} className="space-y-1.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.name}
                        {item.portion && (
                          <span className="ml-1 text-xs font-normal text-slate-500">
                            ({item.portion})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-brand-700">
                        {formatCurrency(item.unitPrice * item.quantity, restaurant.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700"
                        aria-label={`Remove one ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700"
                        aria-label={`Add one ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Optional note (e.g. less spicy)"
                    value={item.notes ?? ''}
                    onChange={(e) => onUpdateNote(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cust-otype">Order Type</Label>
                <Select
                  id="cust-otype"
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as 'Dine-In' | 'Takeaway')}
                >
                  <option value="Dine-In">Dine-In</option>
                  <option value="Takeaway">Takeaway</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-table">
                  {orderType === 'Dine-In' ? 'Table Number *' : 'Token / Note'}
                </Label>
                <Input
                  id="cust-table"
                  placeholder="Table 4"
                  value={tableLabel}
                  onChange={(e) => setTableLabel(e.target.value)}
                  required={orderType === 'Dine-In'}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="cust-name">Your Name (optional)</Label>
              <Input
                id="cust-name"
                placeholder="For order callout"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="cust-note">Order Note (optional)</Label>
              <Textarea
                id="cust-note"
                className="min-h-[60px]"
                placeholder="Allergies or serving requests..."
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
              />
            </div>

            {/* Payment Method Choice */}
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {hasCounter && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('counter')}
                    className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-medium ${
                      paymentMethod === 'counter'
                        ? 'border-brand-600 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Wallet className="h-4 w-4 shrink-0" />
                    Pay at Counter / Table
                  </button>
                )}
                {hasUpi && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-medium ${
                      paymentMethod === 'upi'
                        ? 'border-brand-600 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 shrink-0" />
                    Direct UPI (GPay / PhonePe)
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(totals.subtotal, restaurant.currency)}</span>
              </div>
              {taxPercent > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({taxPercent}%)</span>
                  <span>{formatCurrency(totals.taxAmount, restaurant.currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(totals.total, restaurant.currency)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={onClearCart}
                aria-label="Clear cart"
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
              <Button type="submit" size="lg" className="flex-1" loading={submitting}>
                Send Order · {formatCurrency(totals.total, restaurant.currency)}
              </Button>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
