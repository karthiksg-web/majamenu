import { Link } from 'react-router-dom';
import { CheckCircle2, ChefHat, ReceiptText } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { formatMinutesAgo, type LiveOpsSnapshot } from '@/lib/liveOps';
import type { OrderRecord, OrderStatus } from '@/types';

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending Approval',
  new: 'New Order',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

interface DarkOrderCardData {
  title: string;
  statusLabel: string;
  statusTone: 'amber' | 'green' | 'slate';
  items: Array<{ label: string; amount: string }>;
  footerLeft: string;
  footerRight: string;
}

interface DarkKotCardData {
  title: string;
  badgeText: string;
  badgeTone: 'green' | 'amber';
  items: string[];
  printedText: string;
}

interface LiveOpsPanelProps {
  activeTablesValue: string;
  inKitchenValue: string;
  pendingValue: string;
  pendingLabel?: string;
  todaySalesValue: string;
  orderCard: DarkOrderCardData | null;
  kotCard: DarkKotCardData | null;
  emptyOrderHint?: string;
  emptyKotHint?: string;
  linkTo?: string;
  compact?: boolean;
}

function orderToCardData(order: OrderRecord, currency: string): DarkOrderCardData {
  const prefix = order.tableLabel?.trim() || order.orderType;
  const sourceTag = order.source === 'customer_qr' ? 'QR Order' : order.orderNumber;
  const taxable = Math.max(0, order.subtotal - (order.discountAmount ?? 0));
  const taxAmt = (taxable * (order.taxPercent ?? 0)) / 100;

  return {
    title: `${prefix} · ${sourceTag}`,
    statusLabel: STATUS_LABEL[order.status],
    statusTone:
      order.status === 'ready' || order.status === 'completed'
        ? 'green'
        : order.status === 'cancelled'
          ? 'slate'
          : 'amber',
    items: order.items.slice(0, 3).map((item) => ({
      label: `${item.quantity}× ${item.name}${item.portion ? ` (${item.portion})` : ''}`,
      amount: formatCurrency(item.quantity * item.unitPrice, currency),
    })),
    footerLeft:
      (order.taxPercent ?? 0) > 0
        ? `GST (${order.taxPercent}%)`
        : `Total (${order.items.reduce((s, i) => s + i.quantity, 0)} items)`,
    footerRight:
      (order.taxPercent ?? 0) > 0
        ? formatCurrency(taxAmt, currency)
        : formatCurrency(order.total, currency),
  };
}

function orderToKotData(order: OrderRecord): DarkKotCardData {
  const tableOrType = order.tableLabel?.trim() || order.orderType;
  const isReady = order.status === 'ready';
  return {
    title: `Kitchen Display (${order.orderNumber})`,
    badgeText: isReady ? 'Ready to Serve' : formatMinutesAgo(order.createdAt),
    badgeTone: isReady ? 'green' : 'amber',
    items: order.items
      .slice(0, 3)
      .map(
        (item) =>
          `${item.quantity}× ${item.name}${item.portion ? ` (${item.portion})` : ''}`
      ),
    printedText:
      order.printedPrinters.length > 0
        ? `Thermal KOT Printed · ${tableOrType}`
        : `Awaiting Print · ${tableOrType}`,
  };
}

export function LiveOpsPanel({
  activeTablesValue,
  inKitchenValue,
  pendingValue,
  pendingLabel = 'PENDING APPROVAL',
  todaySalesValue,
  orderCard,
  kotCard,
  emptyOrderHint = 'No active QR or table orders right now.',
  emptyKotHint = 'Kitchen queue is clear.',
  linkTo,
  compact = false,
}: LiveOpsPanelProps) {
  const cardCls =
    'rounded-2xl border border-[#3a3832] bg-[#242320] p-4 sm:p-5 transition-colors hover:border-[#4d4a42]';

  const content = (
    <div
      className={`rounded-3xl border border-[#2f2d28] bg-[#181714] ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      } text-white shadow-xl`}
    >
      {/* Top 4 KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <div className={cardCls}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400 sm:text-[11px]">
            Active Tables
          </p>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {activeTablesValue}
          </p>
        </div>

        <div className={cardCls}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400 sm:text-[11px]">
            In Kitchen (KOT)
          </p>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-[#f5b942] sm:text-2xl">
            {inKitchenValue}
          </p>
        </div>

        <div className={cardCls}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400 sm:text-[11px]">
            {pendingLabel}
          </p>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {pendingValue}
          </p>
        </div>

        <div className={cardCls}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400 sm:text-[11px]">
            Today&apos;s Sales
          </p>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-[#4ade80] sm:text-2xl">
            {todaySalesValue}
          </p>
        </div>
      </div>

      {/* Bottom 2 Live Order / Kitchen Display Cards */}
      <div className="mt-3 grid gap-3 lg:mt-4 lg:grid-cols-2 lg:gap-4">
        {/* Left: Active QR / Table Order */}
        <div className={cardCls}>
          {orderCard ? (
            <>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#3a3832]">
                <p className="flex min-w-0 items-center gap-2 text-sm font-bold text-white">
                  <ReceiptText className="h-4 w-4 shrink-0 text-[#f5b942]" />
                  <span className="truncate">{orderCard.title}</span>
                </p>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    orderCard.statusTone === 'green'
                      ? 'text-[#4ade80]'
                      : orderCard.statusTone === 'slate'
                        ? 'text-stone-400'
                        : 'text-[#f5b942]'
                  }`}
                >
                  {orderCard.statusLabel}
                </span>
              </div>

              <div className="mt-3 space-y-2 text-sm">
                {orderCard.items.map((item, idx) => (
                  <div key={`${item.label}-${idx}`} className="flex items-center justify-between gap-3">
                    <span className="truncate text-stone-200">{item.label}</span>
                    <span className="shrink-0 font-semibold text-white">{item.amount}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#4a473f] pt-2.5 text-xs text-stone-400">
                <span>{orderCard.footerLeft}</span>
                <span className="font-medium text-stone-300">{orderCard.footerRight}</span>
              </div>
            </>
          ) : (
            <div className="flex min-h-[132px] flex-col items-center justify-center gap-1.5 text-center">
              <ReceiptText className="h-5 w-5 text-stone-500" />
              <p className="text-sm font-semibold text-stone-300">QR Order Queue</p>
              <p className="text-xs text-stone-500">{emptyOrderHint}</p>
            </div>
          )}
        </div>

        {/* Right: Kitchen Display (KOT) */}
        <div className={cardCls}>
          {kotCard ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#3a3832]">
                <p className="flex min-w-0 items-center gap-2 text-sm font-bold text-white">
                  <ChefHat className="h-4 w-4 shrink-0 text-[#f5b942]" />
                  <span className="truncate">{kotCard.title}</span>
                </p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    kotCard.badgeTone === 'green'
                      ? 'bg-[#193829] text-[#4ade80]'
                      : 'bg-[#3b2f16] text-[#f5b942]'
                  }`}
                >
                  {kotCard.badgeText}
                </span>
              </div>

              <div className="mt-3 space-y-2 text-sm">
                {kotCard.items.map((label, idx) => (
                  <div key={`${label}-${idx}`} className="flex items-center gap-2 text-stone-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" />
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>

              <p className="mt-3.5 text-xs font-semibold text-[#f5b942]">{kotCard.printedText}</p>
            </>
          ) : (
            <div className="flex min-h-[132px] flex-col items-center justify-center gap-1.5 text-center">
              <ChefHat className="h-5 w-5 text-stone-500" />
              <p className="text-sm font-semibold text-stone-300">Kitchen Display (KOT)</p>
              <p className="text-xs text-stone-500">{emptyKotHint}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (linkTo) {
    return (
      <Link to={linkTo} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-3xl">
        {content}
      </Link>
    );
  }
  return content;
}

export function LiveOpsFromSnapshot({
  snapshot,
  currency,
  linkTo = '/app/orders',
}: {
  snapshot: LiveOpsSnapshot;
  currency: string;
  linkTo?: string;
}) {
  return (
    <LiveOpsPanel
      activeTablesValue={
        snapshot.activeTablesCount > 0
          ? `${snapshot.activeTablesCount} Active`
          : `${snapshot.activeOrdersCount} Open`
      }
      inKitchenValue={`${snapshot.inKitchenCount} Ticket${snapshot.inKitchenCount === 1 ? '' : 's'}`}
      pendingValue={`${snapshot.pendingApprovalCount} Order${snapshot.pendingApprovalCount === 1 ? '' : 's'}`}
      todaySalesValue={formatCurrency(snapshot.todaySales, currency)}
      orderCard={snapshot.featuredOrder ? orderToCardData(snapshot.featuredOrder, currency) : null}
      kotCard={snapshot.kitchenOrder ? orderToKotData(snapshot.kitchenOrder) : null}
      linkTo={linkTo}
      compact
    />
  );
}
