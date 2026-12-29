import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Minus, Plus, Trash2, Wallet } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { calculateOrderTotals, submitCustomerQrOrder } from '@/services/orderService';
import { formatCurrency } from '@/lib/utils';
import type { OrderRecord, PrintableOrderItem, Restaurant } from '@/types';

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
  const [orderType, setOrderType] = useState<'Dine-In' | 'Takeaway'>('Dine-In');
  const [tableLabel, setTableLabel] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  const taxPercent = restaurant.defaultTaxPercent ?? 0;
  const totals = calculateOrderTotals(cart, taxPercent, 0);

  const handleClose = () => {
    setPlacedOrder(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (orderType === 'Dine-In' && !tableLabel.trim()) {
      toast.error('Please enter your table number (e.g. Table 4).');
      return;
    }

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
        paymentMethod: 'counter',
      });
      setPlacedOrder(order);
      onClearCart();
      toast.success(`Order ${order.orderNumber} sent to ${restaurant.name}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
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

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p className="flex items-center justify-center gap-2 font-semibold text-slate-900">
              <Wallet className="h-4 w-4 text-brand-600" />
              Pay at Counter / Counter UPI
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Please pay by Cash or UPI (GPay / PhonePe / Paytm) at the counter or table when your
              bill arrives.
            </p>
          </div>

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

            {/* Payment Info */}
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <div>
                <p className="font-semibold text-slate-900">Pay at Counter / Counter UPI</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pay by Cash or UPI at the counter/table when your bill arrives.
                </p>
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
