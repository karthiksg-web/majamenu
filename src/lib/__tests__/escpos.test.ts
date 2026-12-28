import { describe, expect, it } from 'vitest';
import {
  buildEscPosBytes,
  buildTicketLines,
  createSampleTicket,
  filterItemsForPrinter,
  getLineWidth,
} from '@/lib/escpos';
import type { Restaurant, ThermalPrinter } from '@/types';

const restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'> = {
  name: 'Spice Garden Cafe',
  address: '12 MG Road',
  city: 'Bengaluru',
  phone: '+91 9876543210',
  currency: 'INR',
};

const basePrinter: ThermalPrinter = {
  id: 'p1',
  restaurantId: 'r1',
  name: 'Owner Counter Printer',
  role: 'owner',
  connectionType: 'browser',
  paperWidth: 80,
  isEnabled: true,
  isDefault: true,
  copies: 1,
  autoCut: true,
  openCashDrawer: true,
  showPricesOnKitchen: false,
  categoryFilterNames: [],
  createdAt: 1,
  updatedAt: 1,
};

describe('ESC/POS ticket builder', () => {
  it('maps paper widths to standard thermal character columns', () => {
    expect(getLineWidth(58)).toBe(32);
    expect(getLineWidth(80)).toBe(48);
  });

  it('includes prices, GST, and total on Owner Receipt tickets', () => {
    const ticket = createSampleTicket();
    const lines = buildTicketLines(basePrinter, restaurant, ticket, false);
    const fullText = lines.join('\n');

    expect(fullText).toContain('OWNER / CUSTOMER RECEIPT');
    expect(fullText).toContain('Subtotal');
    expect(fullText).toContain('GST (5%)');
    expect(fullText).toContain('TOTAL');
    expect(fullText).toContain('₹');
  });

  it('hides prices by default on Kitchen KOT tickets and shows item count', () => {
    const kitchenPrinter: ThermalPrinter = {
      ...basePrinter,
      id: 'p2',
      name: 'Main Kitchen Printer',
      role: 'kitchen',
      paperWidth: 58,
      openCashDrawer: false,
      showPricesOnKitchen: false,
    };
    const ticket = createSampleTicket();
    const lines = buildTicketLines(kitchenPrinter, restaurant, ticket, false);
    const fullText = lines.join('\n');

    expect(fullText).toContain('KITCHEN ORDER TICKET');
    expect(fullText).not.toContain('Subtotal');
    expect(fullText).not.toContain('TOTAL');
    expect(fullText).toContain('Total items: 5');
  });

  it('routes only matching categories when categoryFilterNames is configured', () => {
    const barPrinter: ThermalPrinter = {
      ...basePrinter,
      role: 'bar',
      categoryFilterNames: ['Beverages'],
    };
    const ticket = createSampleTicket();
    const filtered = filterItemsForPrinter(ticket.items, barPrinter);

    expect(filtered).toHaveLength(1);
    expect(filtered[0].name).toBe('Filter Coffee');
  });

  it('emits raw ESC/POS init, cash drawer, auto-cut bytes and converts ₹ to ASCII Rs.', () => {
    const ticket = createSampleTicket();
    const bytes = buildEscPosBytes(basePrinter, restaurant, ticket);

    // Starts with ESC @ (0x1B 0x40) initialize printer command
    expect(bytes[0]).toBe(0x1b);
    expect(bytes[1]).toBe(0x40);

    // Feeds leading blank lines before bold header so thermal head never clips line 1
    expect(bytes[5]).toBe(0x0a);
    expect(bytes[6]).toBe(0x0a);

    // Ends with partial cut command GS V 66 0 (0x1D 0x56 0x42 0x00)
    expect(bytes[bytes.length - 4]).toBe(0x1d);
    expect(bytes[bytes.length - 3]).toBe(0x56);
    expect(bytes[bytes.length - 2]).toBe(0x42);
    expect(bytes[bytes.length - 1]).toBe(0x00);

    // Contains ASCII-safe Rs. instead of multi-byte ₹ symbol
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('Rs.');
    expect(decoded).not.toContain('₹');
  });

  it('prints Table label on its own line on 58mm rolls without truncating', () => {
    const narrowPrinter: ThermalPrinter = {
      ...basePrinter,
      paperWidth: 58,
    };
    const text = buildTicketLines(narrowPrinter, restaurant, createSampleTicket(), false).join(
      '\n'
    );
    expect(text).toContain('Table 4');
    expect(text).not.toContain('Table: Tab');
  });

  it('skips Bar printer when an order contains no matching category items', () => {
    const barPrinter: ThermalPrinter = {
      ...basePrinter,
      role: 'bar',
      categoryFilterNames: ['Beverages', 'Juices'],
    };
    const foodOnlyItems = [
      { name: 'Masala Dosa', quantity: 2, unitPrice: 120, category: 'South Indian' },
      { name: 'Paneer Tikka', quantity: 1, unitPrice: 220, category: 'Starters' },
    ];
    expect(filterItemsForPrinter(foodOnlyItems, barPrinter)).toHaveLength(0);
    expect(filterItemsForPrinter(foodOnlyItems, basePrinter)).toHaveLength(2);
  });
});
