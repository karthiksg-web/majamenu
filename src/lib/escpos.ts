import { formatCurrency } from '@/lib/utils';
import type {
  PrintableOrderItem,
  PrintableTicket,
  PrinterRole,
  Restaurant,
  ThermalPrinter,
} from '@/types';

export type SingleTicketMode = Exclude<PrinterRole, 'both'>;

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

export function getLineWidth(paperWidth: 58 | 80): number {
  return paperWidth === 58 ? 32 : 48;
}

function padRight(text: string, width: number): string {
  return text.length >= width ? text.slice(0, width) : text + ' '.repeat(width - text.length);
}

function padLeft(text: string, width: number): string {
  return text.length >= width ? text.slice(0, width) : ' '.repeat(width - text.length) + text;
}

function twoCol(left: string, right: string, width: number): string {
  const space = Math.max(1, width - left.length - right.length);
  if (left.length + right.length + 1 > width) {
    const truncatedLeft = left.slice(0, Math.max(1, width - right.length - 1));
    return `${truncatedLeft} ${right}`;
  }
  return `${left}${' '.repeat(space)}${right}`;
}

function centerText(text: string, width: number): string {
  if (text.length >= width) return text.slice(0, width);
  const leftPad = Math.floor((width - text.length) / 2);
  return ' '.repeat(leftPad) + text;
}

function wrapText(text: string, width: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function asciiSafe(text: string): string {
  // ESC/POS standard printers handle ASCII reliably; replace rupee symbol for raw thermal bytes.
  return text.replace(/₹/g, 'Rs.').replace(/[^\x20-\x7E]/g, ' ');
}

export function filterItemsForPrinter(
  items: PrintableOrderItem[],
  printer: ThermalPrinter
): PrintableOrderItem[] {
  if (!printer.categoryFilterNames || printer.categoryFilterNames.length === 0) {
    return items;
  }
  const allowed = new Set(printer.categoryFilterNames.map((c) => c.trim().toLowerCase()));
  return items.filter((item) => !item.category || allowed.has(item.category.trim().toLowerCase()));
}

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return new Date(ts).toISOString();
  }
}

export function isKitchenStyleRole(role: ThermalPrinter['role']): boolean {
  return role === 'kitchen' || role === 'bar';
}

/**
 * Resolves the ordered ticket layouts a printer produces for a single order.
 * A combo `both` printer outputs the main Receipt Bill first, then the Kitchen KOT.
 */
export function resolvePrinterTicketModes(
  role: PrinterRole,
  roleFilter?: PrinterRole[]
): SingleTicketMode[] {
  const baseModes: SingleTicketMode[] =
    role === 'both' ? ['owner', 'kitchen'] : [role];
  if (!roleFilter || roleFilter.length === 0) return baseModes;
  if (roleFilter.includes('both')) return baseModes;
  return baseModes.filter((m) => roleFilter.includes(m));
}

/**
 * Builds plain-text ticket lines for both on-screen preview and ESC/POS output.
 * Owner receipts include pricing/totals; Kitchen KOTs focus on big readable dish quantities & notes.
 */
export function buildTicketLines(
  printer: ThermalPrinter,
  restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'>,
  ticket: PrintableTicket,
  forRawEscPos = false,
  modeOverride?: SingleTicketMode
): string[] {
  const effectiveRole: SingleTicketMode =
    modeOverride ?? (printer.role === 'both' ? 'owner' : printer.role);
  const width = getLineWidth(printer.paperWidth);
  const sep = '-'.repeat(width);
  const dbl = '='.repeat(width);
  const kitchenMode = isKitchenStyleRole(effectiveRole);
  const showPrices = !kitchenMode || printer.showPricesOnKitchen;
  const items = filterItemsForPrinter(ticket.items, printer);
  const fmtMoney = (amt: number) => {
    const formatted = formatCurrency(amt, restaurant.currency || 'INR');
    return forRawEscPos ? asciiSafe(formatted) : formatted;
  };

  const lines: string[] = [];

  if (kitchenMode) {
    const headerTitle = effectiveRole === 'bar' ? 'BAR / BEVERAGE KOT' : 'KITCHEN ORDER TICKET';
    lines.push(dbl);
    lines.push(centerText(headerTitle, width));
    lines.push(centerText(printer.name.toUpperCase(), width));
    lines.push(dbl);
  } else {
    lines.push(centerText(restaurant.name.toUpperCase(), width));
    if (restaurant.address || restaurant.city) {
      const addr = [restaurant.address, restaurant.city].filter(Boolean).join(', ');
      wrapText(addr, width).forEach((l) => lines.push(centerText(l, width)));
    }
    if (restaurant.phone) {
      lines.push(centerText(`Ph: ${restaurant.phone}`, width));
    }
    if (printer.headerNote) {
      wrapText(printer.headerNote, width).forEach((l) => lines.push(centerText(l, width)));
    }
    lines.push(dbl);
    lines.push(centerText('OWNER / CUSTOMER RECEIPT', width));
    lines.push(sep);
  }

  lines.push(twoCol(`Order #${ticket.orderNumber}`, ticket.orderType, width));
  if (ticket.tableLabel) {
    const cleanTable = ticket.tableLabel.trim();
    const tableText = /^table\b/i.test(cleanTable) ? cleanTable : `Table: ${cleanTable}`;
    const dateText = formatDateTime(ticket.createdAt);
    if (width <= 32 || tableText.length + dateText.length + 1 > width) {
      lines.push(padRight(tableText, width));
      lines.push(padRight(dateText, width));
    } else {
      lines.push(twoCol(tableText, dateText, width));
    }
  } else {
    lines.push(padRight(formatDateTime(ticket.createdAt), width));
  }
  if (ticket.customerName) {
    lines.push(`Customer: ${ticket.customerName}`);
  }
  lines.push(sep);

  if (showPrices) {
    lines.push(twoCol('QTY  ITEM', 'AMOUNT', width));
  } else {
    lines.push('QTY  ITEM');
  }
  lines.push(sep);

  let subtotal = 0;
  if (items.length === 0) {
    lines.push(centerText('(No matching items for this printer)', width));
  } else {
    items.forEach((item) => {
      const lineTotal = item.quantity * item.unitPrice;
      subtotal += lineTotal;
      const qtyPrefix = `${String(item.quantity).padStart(2, ' ')}x  `;
      const itemLabel = item.portion ? `${item.name} (${item.portion})` : item.name;
      if (showPrices) {
        lines.push(twoCol(`${qtyPrefix}${itemLabel}`, fmtMoney(lineTotal), width));
      } else {
        wrapText(`${qtyPrefix}${itemLabel}`, width).forEach((l) => lines.push(l));
      }
      if (item.notes) {
        wrapText(`* Note: ${item.notes}`, Math.max(12, width - 3)).forEach((l) =>
          lines.push(`   ${l}`)
        );
      }
    });
  }

  if (ticket.notes) {
    lines.push(sep);
    wrapText(`ORDER NOTE: ${ticket.notes}`, width).forEach((l) => lines.push(l));
  }

  lines.push(sep);

  if (showPrices && items.length > 0) {
    lines.push(twoCol('Subtotal', fmtMoney(subtotal), width));
    const discount = ticket.discountAmount ?? 0;
    if (discount > 0) {
      lines.push(twoCol('Discount', `-${fmtMoney(discount)}`, width));
    }
    const taxPct = ticket.taxPercent ?? 0;
    const taxable = Math.max(0, subtotal - discount);
    const taxAmount = (taxable * taxPct) / 100;
    if (taxPct > 0) {
      lines.push(twoCol(`GST (${taxPct}%)`, fmtMoney(taxAmount), width));
    }
    lines.push(dbl);
    lines.push(twoCol('TOTAL', fmtMoney(taxable + taxAmount), width));
    lines.push(dbl);
    if (ticket.paymentMethod || ticket.paymentStatus) {
      const methodLabel = ticket.paymentMethod === 'upi' ? 'UPI' : 'Counter / UPI';
      const statusLabel = (ticket.paymentStatus ?? 'unpaid').toUpperCase();
      lines.push(twoCol(`Pay: ${methodLabel}`, statusLabel, width));
      lines.push(sep);
    }
  }

  if (kitchenMode) {
    const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
    lines.push(padLeft(`Total items: ${totalUnits}`, width));
    lines.push(dbl);
  } else {
    const footer = printer.footerNote || 'Thank you! Visit again.';
    wrapText(footer, width).forEach((l) => lines.push(centerText(l, width)));
    lines.push(centerText('Powered by Maja Menu', width));
  }

  return forRawEscPos ? lines.map(asciiSafe) : lines;
}

/**
 * Encodes one or more ticket sections into raw ESC/POS bytes suitable for 58mm/80mm thermal printers.
 * Combo (`both`) printers emit the Owner Receipt followed by the Kitchen KOT in one print job.
 */
export function buildEscPosBytes(
  printer: ThermalPrinter,
  restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'>,
  ticket: PrintableTicket,
  modesOverride?: SingleTicketMode[]
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: number[] = [];

  const pushBytes = (bytes: number[]) => {
    for (const b of bytes) chunks.push(b);
  };
  const pushTextLine = (line: string) => {
    const encoded = encoder.encode(line);
    encoded.forEach((b) => chunks.push(b));
    chunks.push(LF);
  };

  const modes =
    modesOverride && modesOverride.length > 0
      ? modesOverride
      : resolvePrinterTicketModes(printer.role);
  const copies = Math.max(1, Math.min(5, printer.copies || 1));

  // Initialize printer
  pushBytes([ESC, 0x40]);
  // Select Font A (standard)
  pushBytes([ESC, 0x4d, 0x00]);

  for (let c = 0; c < copies; c++) {
    let drawerKickedThisCopy = false;

    for (const mode of modes) {
      // Leading feed lines wake up thermal head & clear unprintable top dead-zone so line 1 never clips
      pushBytes([LF, LF]);

      const lines = buildTicketLines(printer, restaurant, ticket, true, mode);

      // Slightly emphasize first header line
      pushBytes([ESC, 0x45, 0x01]);
      if (lines[0]) pushTextLine(lines[0]);
      pushBytes([ESC, 0x45, 0x00]);

      for (let i = 1; i < lines.length; i++) {
        pushTextLine(lines[i]);
      }

      // Feed extra blank lines so tear bar clears text
      pushBytes([LF, LF, LF]);

      if (
        printer.openCashDrawer &&
        !isKitchenStyleRole(mode) &&
        !drawerKickedThisCopy
      ) {
        // Standard kick pulse on pin 2 (once per order copy on receipt ticket)
        pushBytes([ESC, 0x70, 0x00, 0x19, 0xfa]);
        drawerKickedThisCopy = true;
      }

      if (printer.autoCut) {
        // Partial cut (GS V 66 0)
        pushBytes([GS, 0x56, 0x42, 0x00]);
      } else if (modes.length > 1 && mode !== modes[modes.length - 1]) {
        // Manual tear separator when auto-cut is disabled
        pushTextLine('-'.repeat(getLineWidth(printer.paperWidth)));
        pushBytes([LF, LF]);
      }
    }
  }

  return new Uint8Array(chunks);
}

export function createSampleTicket(): PrintableTicket {
  return {
    orderNumber: 'TEST-101',
    tableLabel: 'Table 4',
    orderType: 'Dine-In',
    customerName: 'Sample Guest',
    createdAt: Date.now(),
    taxPercent: 5,
    notes: 'Sample test print from Maja Menu',
    items: [
      {
        name: 'Masala Dosa',
        quantity: 2,
        unitPrice: 120,
        category: 'South Indian',
        portion: 'Full',
        notes: 'Extra crisp, less ghee',
      },
      {
        name: 'Paneer Butter Masala',
        quantity: 1,
        unitPrice: 240,
        category: 'Main Course',
        notes: 'Medium spicy',
      },
      {
        name: 'Filter Coffee',
        quantity: 2,
        unitPrice: 45,
        category: 'Beverages',
      },
    ],
  };
}
