import { buildEscPosBytes, buildTicketLines, filterItemsForPrinter } from './escpos';
import type { PrintableTicket, Restaurant, ThermalPrinter } from '@/types';

// Minimal WebUSB / Web Bluetooth typings for strict TS builds without extra @types packages.
interface UsbEndpoint {
  endpointNumber: number;
  direction: 'in' | 'out';
}
interface UsbInterface {
  interfaceNumber: number;
  alternates: Array<{ endpoints: UsbEndpoint[] }>;
}
interface UsbDeviceLike {
  vendorId: number;
  productId: number;
  productName?: string;
  configuration?: { interfaces: UsbInterface[] };
  open: () => Promise<void>;
  close: () => Promise<void>;
  selectConfiguration: (num: number) => Promise<void>;
  claimInterface: (num: number) => Promise<void>;
  transferOut: (endpointNumber: number, data: BufferSource) => Promise<{ status: string }>;
}

interface BtCharacteristicLike {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValue: (data: BufferSource) => Promise<void>;
}
interface BtServiceLike {
  getCharacteristics: () => Promise<BtCharacteristicLike[]>;
}
interface BtServerLike {
  connect: () => Promise<{
    getPrimaryServices: () => Promise<BtServiceLike[]>;
  }>;
  connected: boolean;
  disconnect: () => void;
}
interface BtDeviceLike {
  name?: string;
  gatt?: BtServerLike;
}

interface NavigatorWithHardware extends Navigator {
  usb?: {
    requestDevice: (options: { filters: Array<{ vendorId?: number }> }) => Promise<UsbDeviceLike>;
  };
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BtDeviceLike>;
  };
}

export function getBrowserHardwareSupport() {
  const nav = navigator as NavigatorWithHardware;
  return {
    webusb: Boolean(nav.usb),
    webbluetooth: Boolean(nav.bluetooth),
    browser: true,
  };
}

export interface PairedUsbInfo {
  vendorId: number;
  productId: number;
  productName?: string;
}

export async function pairUsbPrinter(): Promise<PairedUsbInfo> {
  const nav = navigator as NavigatorWithHardware;
  if (!nav.usb) {
    throw new Error('WebUSB is not supported in this browser. Use Chrome/Edge or choose Browser Print.');
  }
  const device = await nav.usb.requestDevice({ filters: [] });
  return {
    vendorId: device.vendorId,
    productId: device.productId,
    productName: device.productName,
  };
}

export async function pairBluetoothPrinter(): Promise<{ name: string }> {
  const nav = navigator as NavigatorWithHardware;
  if (!nav.bluetooth) {
    throw new Error(
      'Web Bluetooth is not supported in this browser. Use Chrome/Edge on Android/Desktop or choose Browser Print.'
    );
  }
  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'],
  });
  return { name: device.name || 'Bluetooth Thermal Printer' };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function printViaBrowserDialog(
  printer: ThermalPrinter,
  restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'>,
  ticket: PrintableTicket
): void {
  const lines = buildTicketLines(printer, restaurant, ticket, false);
  const copies = Math.max(1, Math.min(5, printer.copies || 1));
  const widthMm = printer.paperWidth === 58 ? '58mm' : '80mm';
  const fontSize = printer.paperWidth === 58 ? '11px' : '12px';

  const blockHtml = `<pre class="ticket">${escapeHtml(lines.join('\n'))}</pre>`;
  const bodyHtml = Array.from({ length: copies })
    .map(() => blockHtml)
    .join('<div class="cut"></div>');

  const win = window.open('', '_blank', 'width=420,height=640');
  if (!win) {
    throw new Error('Pop-up was blocked. Please allow pop-ups to open the thermal print preview.');
  }

  win.document.open();
  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(printer.name)} — ${escapeHtml(ticket.orderNumber)}</title>
<style>
  @page { size: ${widthMm} auto; margin: 0; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 6mm 2mm 8mm 2mm;
    background: #fff;
    color: #000;
    font-family: "Courier New", Courier, monospace;
  }
  .ticket {
    width: 100%;
    max-width: ${widthMm};
    margin: 0 auto;
    padding-top: 2mm;
    font-size: ${fontSize};
    line-height: 1.35;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .cut {
    margin: 14px 0;
    border-top: 1px dashed #999;
    page-break-after: always;
  }
  @media print {
    /* Keep safe top/bottom padding so thermal printers do not clip the very first line */
    body { padding: 6mm 2mm 8mm 2mm; }
    .cut { border-top: none; margin: 0; }
  }
</style>
</head>
<body>${bodyHtml}
<script>
  window.addEventListener('load', function() {
    setTimeout(function() { window.print(); }, 150);
  });
</script>
</body>
</html>`);
  win.document.close();
}

async function printViaWebUsb(bytes: Uint8Array, printer: ThermalPrinter): Promise<void> {
  const nav = navigator as NavigatorWithHardware;
  if (!nav.usb) {
    throw new Error('WebUSB is not available in this browser. Switch to Browser Print.');
  }
  const device = await nav.usb.requestDevice({
    filters: printer.usbVendorId ? [{ vendorId: printer.usbVendorId }] : [],
  });
  await device.open();
  try {
    if (!device.configuration) {
      await device.selectConfiguration(1);
    }
    const iface = device.configuration?.interfaces[0];
    if (!iface) throw new Error('No writable USB interface found on this printer.');
    await device.claimInterface(iface.interfaceNumber);
    const outEp = iface.alternates[0]?.endpoints.find((e) => e.direction === 'out');
    if (!outEp) throw new Error('No USB OUT endpoint found on this printer.');
    await device.transferOut(outEp.endpointNumber, bytes.buffer as ArrayBuffer);
  } finally {
    await device.close().catch(() => {});
  }
}

async function printViaWebBluetooth(bytes: Uint8Array): Promise<void> {
  const nav = navigator as NavigatorWithHardware;
  if (!nav.bluetooth) {
    throw new Error('Web Bluetooth is not available in this browser. Switch to Browser Print.');
  }
  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'],
  });
  if (!device.gatt) throw new Error('Selected Bluetooth device does not support GATT.');
  const server = await device.gatt.connect();
  try {
    const services = await server.getPrimaryServices();
    let targetChar: BtCharacteristicLike | null = null;
    for (const svc of services) {
      const chars = await svc.getCharacteristics();
      const writable = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse);
      if (writable) {
        targetChar = writable;
        break;
      }
    }
    if (!targetChar) {
      throw new Error('No writable Bluetooth print characteristic found on this device.');
    }
    // Chunk to 180 bytes for broad BLE thermal printer compatibility
    const chunkSize = 180;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      const slice = bytes.slice(offset, offset + chunkSize);
      await targetChar.writeValue(slice.buffer as ArrayBuffer);
    }
  } finally {
    if (device.gatt.connected) device.gatt.disconnect();
  }
}

async function printViaNetworkBridge(bytes: Uint8Array, printer: ThermalPrinter): Promise<void> {
  const bridgeUrl = printer.bridgeUrl?.trim();
  if (!bridgeUrl) {
    throw new Error(
      'Browsers cannot open raw TCP sockets to port 9100 directly. Enter your local HTTP Print Bridge URL (e.g. http://localhost:9191/print) or use Browser Print.'
    );
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const payloadBase64 = btoa(binary);

  const response = await fetch(bridgeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      host: printer.networkHost,
      port: printer.networkPort ?? 9100,
      printerName: printer.name,
      role: printer.role,
      paperWidth: printer.paperWidth,
      dataBase64: payloadBase64,
    }),
  });
  if (!response.ok) {
    throw new Error(`Print bridge responded with HTTP ${response.status}.`);
  }
}

export async function printTicketToPrinter(
  printer: ThermalPrinter,
  restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'>,
  ticket: PrintableTicket
): Promise<void> {
  if (printer.connectionType === 'browser') {
    printViaBrowserDialog(printer, restaurant, ticket);
    return;
  }

  const bytes = buildEscPosBytes(printer, restaurant, ticket);

  if (printer.connectionType === 'webusb') {
    await printViaWebUsb(bytes, printer);
    return;
  }
  if (printer.connectionType === 'webbluetooth') {
    await printViaWebBluetooth(bytes);
    return;
  }
  if (printer.connectionType === 'network') {
    await printViaNetworkBridge(bytes, printer);
    return;
  }
}

export interface DispatchSummary {
  printed: string[];
  skipped: string[];
  failed: Array<{ name: string; error: string }>;
}

/**
 * Automatically routes an order ticket to all enabled matching thermal printers.
 * Printers whose category filter matches zero items in this order are safely skipped.
 */
export async function dispatchOrderToPrinters(
  printers: ThermalPrinter[],
  restaurant: Pick<Restaurant, 'name' | 'address' | 'city' | 'phone' | 'currency'>,
  ticket: PrintableTicket,
  roleFilter?: Array<ThermalPrinter['role']>
): Promise<DispatchSummary> {
  const summary: DispatchSummary = { printed: [], skipped: [], failed: [] };

  const targets = printers.filter((p) => {
    if (!p.isEnabled) return false;
    if (roleFilter && !roleFilter.includes(p.role)) return false;
    return true;
  });

  for (const printer of targets) {
    const matchedItems = filterItemsForPrinter(ticket.items, printer);
    if (matchedItems.length === 0) {
      summary.skipped.push(printer.name);
      continue;
    }
    try {
      await printTicketToPrinter(printer, restaurant, ticket);
      summary.printed.push(printer.name);
    } catch (err) {
      summary.failed.push({
        name: printer.name,
        error: err instanceof Error ? err.message : 'Unknown print error',
      });
    }
  }

  return summary;
}
