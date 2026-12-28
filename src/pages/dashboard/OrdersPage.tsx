import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalOrderAlerts } from '@/contexts/OrderAlertContext';
import { useOrderAlertEngine } from '@/hooks/useOrderAlertEngine';
import { OrderSoundSettingsModal } from '@/components/orders/OrderSoundSettingsModal';
import {
  fetchMenuCategories,
  fetchMenuItems,
  fetchRestaurantMenus,
} from '@/services/menuService';
import { fetchRestaurantPrinters } from '@/services/printerService';
import {
  calculateOrderTotals,
  createOrder,
  orderToPrintableTicket,
  recordOrderPrintedPrinters,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '@/services/orderService';
import { dispatchOrderToPrinters } from '@/lib/thermalPrint';
import { FOOD_TYPE_META, formatCurrency } from '@/lib/utils';
import type { MenuItem, OrderRecord, OrderStatus, PrintableOrderItem } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Label, Select } from '@/components/ui/FormControls';

const STATUS_BADGE: Record<OrderStatus, 'brand' | 'warning' | 'info' | 'success' | 'danger'> = {
  pending: 'warning',
  new: 'brand',
  preparing: 'warning',
  ready: 'info',
  completed: 'success',
  cancelled: 'danger',
};

export function OrdersPage() {
  const { activeRestaurant, user, profile } = useAuth();
  const queryClient = useQueryClient();
  const contextAlerts = useOptionalOrderAlerts();
  const fallbackAlerts = useOrderAlertEngine({
    restaurantId: activeRestaurant?.id,
    enabled: !contextAlerts && Boolean(activeRestaurant?.id),
    ordersRoute: '/staff/orders',
  });
  const {
    orders: liveOrders,
    ordersLoading,
    pendingOrders,
    prefs: soundPrefs,
    audioLocked,
    updatePrefs: updateSoundPrefs,
    unlockAudio,
    testSound,
  } = contextAlerts ?? fallbackAlerts;

  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [selectedMenuId, setSelectedMenuId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PrintableOrderItem[]>([]);
  const [orderType, setOrderType] = useState<'Dine-In' | 'Takeaway' | 'Counter'>('Dine-In');
  const [tableLabel, setTableLabel] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [taxPercent, setTaxPercent] = useState(activeRestaurant?.defaultTaxPercent ?? 5);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const menusQuery = useQuery({
    queryKey: ['menus', activeRestaurant?.id],
    queryFn: () => fetchRestaurantMenus(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const menus = useMemo(() => menusQuery.data ?? [], [menusQuery.data]);
  const activeMenu = menus.find((m) => m.id === selectedMenuId) ?? menus[0] ?? null;

  const categoriesQuery = useQuery({
    queryKey: ['categories', activeMenu?.id, activeRestaurant?.id],
    queryFn: () => fetchMenuCategories(activeMenu!.id, activeRestaurant?.id),
    enabled: Boolean(activeMenu?.id && activeRestaurant?.id),
  });

  const itemsQuery = useQuery({
    queryKey: ['items', activeMenu?.id, activeRestaurant?.id],
    queryFn: () => fetchMenuItems(activeMenu!.id, activeRestaurant?.id),
    enabled: Boolean(activeMenu?.id && activeRestaurant?.id),
  });

  const printersQuery = useQuery({
    queryKey: ['printers', activeRestaurant?.id],
    queryFn: () => fetchRestaurantPrinters(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    (categoriesQuery.data ?? []).forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categoriesQuery.data]);

  const availableItems = useMemo(() => {
    return (itemsQuery.data ?? []).filter((item) => {
      if (!item.isAvailable) return false;
      if (!search.trim()) return true;
      return item.name.toLowerCase().includes(search.toLowerCase());
    });
  }, [itemsQuery.data, search]);

  const enabledPrinters = useMemo(
    () => (printersQuery.data ?? []).filter((p) => p.isEnabled),
    [printersQuery.data]
  );

  const totals = useMemo(
    () => calculateOrderTotals(cart, taxPercent, discountAmount),
    [cart, taxPercent, discountAmount]
  );

  const addToCart = (item: MenuItem) => {
    const categoryName = categoryNameById.get(item.categoryId);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.name === item.name && c.portion === item.portionDetails);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          name: item.name,
          quantity: 1,
          unitPrice: item.price,
          category: categoryName,
          portion: item.portionDetails,
        },
      ];
    });
  };

  const updateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const newQty = next[index].quantity + delta;
      if (newQty <= 0) next.splice(index, 1);
      else next[index] = { ...next[index], quantity: newQty };
      return next;
    });
  };

  const updateCartNote = (index: number, notes: string) => {
    setCart((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], notes };
      return next;
    });
  };

  const placeOrderMutation = useMutation({
    mutationFn: async (shouldPrint: boolean) => {
      if (!activeRestaurant || !user) throw new Error('Sign in and select a restaurant first.');
      const order = await createOrder({
        restaurantId: activeRestaurant.id,
        orderType,
        tableLabel,
        customerName,
        notes: orderNote,
        items: cart,
        taxPercent,
        discountAmount,
        createdByUid: user.uid,
        createdByName: profile?.displayName || user.displayName || user.email || 'Staff',
      });

      if (shouldPrint && enabledPrinters.length > 0) {
        const summary = await dispatchOrderToPrinters(
          enabledPrinters,
          activeRestaurant,
          orderToPrintableTicket(order)
        );
        if (summary.printed.length > 0) {
          await recordOrderPrintedPrinters(order.id, summary.printed);
        }
        return { order, summary };
      }
      return { order, summary: null };
    },
    onSuccess: ({ order, summary }) => {
      setCart([]);
      setTableLabel('');
      setCustomerName('');
      setOrderNote('');
      setDiscountAmount(0);
      void queryClient.invalidateQueries({ queryKey: ['orders', activeRestaurant?.id] });

      if (!summary) {
        toast.success(`Order ${order.orderNumber} saved.`);
        return;
      }
      if (summary.printed.length > 0) {
        toast.success(
          `Order ${order.orderNumber} sent to: ${summary.printed.join(', ')}` +
            (summary.skipped.length > 0 ? ` (skipped: ${summary.skipped.join(', ')})` : '')
        );
      } else {
        toast.info(`Order ${order.orderNumber} saved. No matching enabled printers.`);
      }
      summary.failed.forEach((f) => toast.error(`${f.name}: ${f.error}`));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not place order.'),
  });

  const handleReprint = async (
    order: OrderRecord,
    roleFilter?: Array<'owner' | 'kitchen' | 'bar' | 'other'>
  ) => {
    if (!activeRestaurant) return;
    setPrintingOrderId(order.id);
    try {
      const summary = await dispatchOrderToPrinters(
        enabledPrinters,
        activeRestaurant,
        orderToPrintableTicket(order),
        roleFilter
      );
      if (summary.printed.length > 0) {
        const merged = Array.from(new Set([...order.printedPrinters, ...summary.printed]));
        await recordOrderPrintedPrinters(order.id, merged);
        void queryClient.invalidateQueries({ queryKey: ['orders', activeRestaurant.id] });
        toast.success(`Reprinted on: ${summary.printed.join(', ')}`);
      } else {
        toast.info('No enabled printers matched this reprint filter.');
      }
      summary.failed.forEach((f) => toast.error(`${f.name}: ${f.error}`));
    } finally {
      setPrintingOrderId(null);
    }
  };

  const handleApproveAndPrint = async (order: OrderRecord) => {
    if (!activeRestaurant) return;
    setPrintingOrderId(order.id);
    try {
      await updateOrderStatus(order.id, 'new');
      const summary = await dispatchOrderToPrinters(
        enabledPrinters,
        activeRestaurant,
        orderToPrintableTicket({ ...order, status: 'new' })
      );
      if (summary.printed.length > 0) {
        await recordOrderPrintedPrinters(order.id, summary.printed);
        toast.success(`Approved ${order.orderNumber} & sent to: ${summary.printed.join(', ')}`);
      } else {
        toast.success(`Approved ${order.orderNumber}.`);
      }
      summary.failed.forEach((f) => toast.error(`${f.name}: ${f.error}`));
    } finally {
      setPrintingOrderId(null);
    }
  };

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="font-medium text-slate-800">Please create your restaurant profile first.</p>
          <Link to="/app/restaurant" className="mt-4 inline-block">
            <Button>Go to Restaurant Profile</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders &amp; Auto-Print (KOT)</h1>
          <p className="mt-1 text-sm text-slate-600">
            Punch counter or table orders and automatically route tickets to your{' '}
            <strong>Owner Receipt</strong> and <strong>Kitchen / Bar KOT</strong> printers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => updateSoundPrefs({ enabled: !soundPrefs.enabled })}
            title="Toggle sound alert for new QR orders"
          >
            {soundPrefs.enabled ? (
              <Bell className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <BellOff className="h-3.5 w-3.5 text-slate-400" />
            )}
            {soundPrefs.enabled ? 'Alert ON' : 'Muted'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSoundModalOpen(true)}
            title="Configure alert tone, volume, and repeat reminder"
          >
            <Volume2 className="h-3.5 w-3.5 text-slate-600" />
            Sound
          </Button>
          <Badge variant={enabledPrinters.length > 0 ? 'success' : 'warning'}>
            <Printer className="h-3 w-3" />
            {enabledPrinters.length} printer(s) ready
          </Badge>
          <Link to="/app/printers">
            <Button variant="outline" size="sm">
              Manage Printers
            </Button>
          </Link>
        </div>
      </div>

      {soundPrefs.enabled && audioLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Browser audio is muted until you interact. Click <strong>Enable Sound</strong> so
              incoming QR orders ring out loud.
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void unlockAudio().then((unlocked) => {
                if (unlocked) {
                  void testSound().then(() =>
                    toast.success('Order notification sound enabled!')
                  );
                } else {
                  toast.error('Browser blocked audio. Check site sound permissions.');
                }
              })
            }
          >
            Enable Sound
          </Button>
        </div>
      )}

      {/* Live Pending Customer QR Orders Banner */}
      {pendingOrders.length > 0 && (
        <Card className="border-2 border-amber-300 bg-amber-50/70">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-amber-900">
              <Bell className="h-4 w-4 text-amber-600" />
              Pending QR Orders ({pendingOrders.length}) — Approve Before Printing
            </CardTitle>
            <CardDescription className="text-amber-800/80">
              Verify UPI Soundbox/app if marked UPI, then click Approve &amp; Print to send to
              Kitchen KOT.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-slate-900">
                      {order.orderNumber}
                    </span>
                    <Badge variant="brand">
                      {order.tableLabel || order.orderType}
                    </Badge>
                    <Badge variant={order.paymentMethod === 'upi' ? 'info' : 'default'}>
                      {order.paymentMethod === 'upi' ? 'Direct UPI' : 'Pay at Counter'}
                    </Badge>
                    <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'warning'}>
                      {order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
                    </Badge>
                    {order.paymentMethod === 'upi' &&
                      order.paymentStatus !== 'paid' &&
                      order.paymentExpiresAt && (() => {
                        const remMs = Math.max(0, order.paymentExpiresAt - nowTs);
                        const remSec = Math.ceil(remMs / 1000);
                        const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
                        const ss = String(remSec % 60).padStart(2, '0');
                        return remMs <= 0 ? (
                          <Badge variant="danger">UPI Expired</Badge>
                        ) : (
                          <Badge variant="info">UPI: {mm}:{ss}</Badge>
                        );
                      })()}
                  </div>
                  <p className="text-xs text-slate-600">
                    {order.items
                      .map((i) => `${i.quantity}× ${i.name}${i.portion ? ` (${i.portion})` : ''}`)
                      .join(', ')}
                  </p>
                  {order.notes && (
                    <p className="text-[11px] italic text-amber-800">Note: {order.notes}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-brand-700">
                    {formatCurrency(order.total, activeRestaurant.currency)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void updateOrderPaymentStatus(
                        order.id,
                        order.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                      ).then(() =>
                        toast.success(
                          order.paymentStatus === 'paid'
                            ? 'Marked unpaid.'
                            : 'Marked PAID.'
                        )
                      )
                    }
                  >
                    {order.paymentStatus === 'paid' ? 'Unpaid' : 'Mark Paid'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() =>
                      void updateOrderStatus(order.id, 'cancelled').then(() =>
                        toast.success(`Rejected ${order.orderNumber}.`)
                      )
                    }
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    loading={printingOrderId === order.id}
                    onClick={() => void handleApproveAndPrint(order)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve &amp; Print
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Mode Switch */}
      <div className="flex gap-2">
        <Button
          variant={tab === 'new' ? 'default' : 'outline'}
          onClick={() => setTab('new')}
        >
          <ShoppingBag className="h-4 w-4" />
          New Order
        </Button>
        <Button
          variant={tab === 'history' ? 'default' : 'outline'}
          onClick={() => setTab('history')}
        >
          <ClipboardList className="h-4 w-4" />
          Order History ({liveOrders.length})
        </Button>
      </div>

      {tab === 'new' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Menu Dish Picker */}
          <div className="space-y-4 lg:col-span-7">
            <Card>
              <CardContent className="flex flex-wrap gap-3 pt-5">
                <Select
                  className="w-full sm:w-52"
                  aria-label="Select menu"
                  value={activeMenu?.id ?? ''}
                  onChange={(e) => setSelectedMenuId(e.target.value)}
                >
                  {menus.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search available dishes..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </CardContent>
            </Card>

            {availableItems.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-slate-500">
                  No available dishes found in this menu.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {availableItems.map((item) => {
                  const food = FOOD_TYPE_META[item.foodType];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addToCart(item)}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-brand-400 hover:bg-brand-50/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border ${food.color}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${food.dot}`} />
                          </span>
                          <span className="truncate font-semibold text-slate-900">{item.name}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {categoryNameById.get(item.categoryId) || 'Uncategorized'}
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-brand-700">
                        {formatCurrency(item.price, activeRestaurant.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Current Order Ticket */}
          <Card className="h-fit lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Current Order Ticket</CardTitle>
              <CardDescription>
                Prints Owner Receipt (with prices) &amp; Kitchen KOT (by category).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="o-type">Order Type</Label>
                  <Select
                    id="o-type"
                    value={orderType}
                    onChange={(e) =>
                      setOrderType(e.target.value as 'Dine-In' | 'Takeaway' | 'Counter')
                    }
                  >
                    <option value="Dine-In">Dine-In</option>
                    <option value="Takeaway">Takeaway</option>
                    <option value="Counter">Counter</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="o-table">Table / Token</Label>
                  <Input
                    id="o-table"
                    placeholder="Table 4"
                    value={tableLabel}
                    onChange={(e) => setTableLabel(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="o-cust">Guest Name (opt.)</Label>
                  <Input
                    id="o-cust"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="o-tax">GST / Tax (%)</Label>
                  <Input
                    id="o-tax"
                    type="number"
                    min="0"
                    max="30"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3">
                {cart.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Tap dishes on the left to add them to this ticket.
                  </p>
                ) : (
                  cart.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="space-y-1.5 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatCurrency(item.unitPrice, activeRestaurant.currency)} each
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100"
                            aria-label={`Increase ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <Input
                        placeholder="Kitchen note (e.g. less spicy, no onion)"
                        value={item.notes ?? ''}
                        onChange={(e) => updateCartNote(idx, e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="o-note">Order Note (optional)</Label>
                <Input
                  id="o-note"
                  placeholder="Pack cutlery / serve together"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(totals.subtotal, activeRestaurant.currency)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Discount</span>
                  <input
                    type="number"
                    min="0"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="h-7 w-20 rounded border border-slate-300 bg-white px-2 text-right text-xs"
                  />
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST ({taxPercent}%)</span>
                  <span>{formatCurrency(totals.taxAmount, activeRestaurant.currency)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-slate-900">
                  <span>Total</span>
                  <span>{formatCurrency(totals.total, activeRestaurant.currency)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  className="w-full"
                  size="lg"
                  disabled={cart.length === 0}
                  loading={placeOrderMutation.isPending}
                  onClick={() => placeOrderMutation.mutate(true)}
                >
                  <Printer className="h-4 w-4" />
                  Place Order &amp; Print Tickets
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={cart.length === 0 || placeOrderMutation.isPending}
                    onClick={() => placeOrderMutation.mutate(false)}
                  >
                    Save Only
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={cart.length === 0}
                    onClick={() => setCart([])}
                    aria-label="Clear order cart"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Orders</CardTitle>
            <CardDescription>
              Reprint Owner Receipts or Kitchen KOTs anytime with one click.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {ordersLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading orders...</p>
            ) : liveOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No orders yet. Create your first order from the New Order tab.
              </p>
            ) : (
              <div className="space-y-3">
                {liveOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-slate-900">
                          {order.orderNumber}
                        </span>
                        <Badge variant={STATUS_BADGE[order.status]}>{order.status}</Badge>
                        <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'warning'}>
                          {order.paymentMethod === 'upi' ? 'UPI · ' : 'Counter · '}
                          {order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
                        </Badge>
                        {order.source === 'customer_qr' && <Badge variant="info">QR Order</Badge>}
                        <span className="text-xs text-slate-500">
                          {order.orderType}
                          {order.tableLabel ? ` · ${order.tableLabel}` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-brand-700">
                          {formatCurrency(order.total, activeRestaurant.currency)}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void updateOrderPaymentStatus(
                              order.id,
                              order.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                            ).then(() =>
                              toast.success(
                                order.paymentStatus === 'paid'
                                  ? `${order.orderNumber} marked unpaid.`
                                  : `${order.orderNumber} marked PAID.`
                              )
                            )
                          }
                        >
                          {order.paymentStatus === 'paid' ? 'Set Unpaid' : 'Mark Paid'}
                        </Button>
                        <Select
                          className="h-8 w-auto text-xs"
                          aria-label={`Status for ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) => {
                            const status = e.target.value as OrderStatus;
                            void updateOrderStatus(order.id, status).then(() => {
                              toast.success(`${order.orderNumber} marked ${status}.`);
                            });
                          }}
                        >
                          <option value="pending">Pending</option>
                          <option value="new">New</option>
                          <option value="preparing">Preparing</option>
                          <option value="ready">Ready</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </Select>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <span className="text-[11px] text-slate-500">
                        {order.printedPrinters.length > 0
                          ? `Printed: ${order.printedPrinters.join(', ')}`
                          : 'Not printed yet'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          loading={printingOrderId === order.id}
                          onClick={() => void handleReprint(order, ['owner'])}
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Owner
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={printingOrderId === order.id}
                          onClick={() => void handleReprint(order, ['kitchen', 'bar'])}
                        >
                          <ChefHat className="h-3.5 w-3.5" />
                          Kitchen KOT
                        </Button>
                        <Button
                          size="sm"
                          loading={printingOrderId === order.id}
                          onClick={() => void handleReprint(order)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Print All
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <OrderSoundSettingsModal
        open={soundModalOpen}
        onClose={() => setSoundModalOpen(false)}
        prefs={soundPrefs}
        audioLocked={audioLocked}
        onUpdatePrefs={updateSoundPrefs}
        onTestSound={testSound}
      />
    </div>
  );
}
