import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import type {
  PrinterConnectionType,
  PrinterRole,
  ThermalPaperWidth,
  ThermalPrinter,
} from '@/types';

export interface SavePrinterInput {
  restaurantId: string;
  name: string;
  role: PrinterRole;
  connectionType: PrinterConnectionType;
  paperWidth: ThermalPaperWidth;
  isEnabled: boolean;
  isDefault: boolean;
  copies: number;
  autoCut: boolean;
  openCashDrawer: boolean;
  showPricesOnKitchen: boolean;
  categoryFilterNames: string[];
  usbVendorId?: number;
  usbProductId?: number;
  bluetoothDeviceName?: string;
  networkHost?: string;
  networkPort?: number;
  bridgeUrl?: string;
  headerNote?: string;
  footerNote?: string;
}

export async function fetchRestaurantPrinters(restaurantId: string): Promise<ThermalPrinter[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, 'printers'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ThermalPrinter);
}

export async function createPrinter(input: SavePrinterInput): Promise<ThermalPrinter> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'printers'));
  const now = Date.now();
  const printer: ThermalPrinter = {
    id: ref.id,
    restaurantId: input.restaurantId,
    name: input.name.trim(),
    role: input.role,
    connectionType: input.connectionType,
    paperWidth: input.paperWidth,
    isEnabled: input.isEnabled,
    isDefault: input.isDefault,
    copies: Math.max(1, Math.min(5, Math.round(input.copies || 1))),
    autoCut: input.autoCut,
    openCashDrawer: input.role === 'owner' || input.role === 'both' ? input.openCashDrawer : false,
    showPricesOnKitchen: input.showPricesOnKitchen,
    categoryFilterNames: input.categoryFilterNames,
    usbVendorId: input.usbVendorId,
    usbProductId: input.usbProductId,
    bluetoothDeviceName: input.bluetoothDeviceName?.trim() || undefined,
    networkHost: input.networkHost?.trim() || undefined,
    networkPort: input.networkPort || 9100,
    bridgeUrl: input.bridgeUrl?.trim() || undefined,
    headerNote: input.headerNote?.trim() || undefined,
    footerNote: input.footerNote?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };

  if (printer.isDefault) {
    const existing = await fetchRestaurantPrinters(input.restaurantId);
    const batch = writeBatch(db);
    existing
      .filter((p) => p.role === printer.role && p.isDefault)
      .forEach((p) => batch.update(doc(db, 'printers', p.id), { isDefault: false, updatedAt: now }));
    batch.set(ref, printer);
    await batch.commit();
  } else {
    await setDoc(ref, printer);
  }

  return printer;
}

export async function updatePrinter(
  printerId: string,
  restaurantId: string,
  updates: Partial<Omit<ThermalPrinter, 'id' | 'restaurantId' | 'createdAt'>>
): Promise<void> {
  const db = getFirebaseDb();
  const now = Date.now();

  if (updates.isDefault && updates.role) {
    const existing = await fetchRestaurantPrinters(restaurantId);
    const batch = writeBatch(db);
    existing
      .filter((p) => p.id !== printerId && p.role === updates.role && p.isDefault)
      .forEach((p) => batch.update(doc(db, 'printers', p.id), { isDefault: false, updatedAt: now }));
    batch.update(doc(db, 'printers', printerId), { ...updates, updatedAt: now });
    await batch.commit();
    return;
  }

  await updateDoc(doc(db, 'printers', printerId), {
    ...updates,
    updatedAt: now,
  });
}

export async function deletePrinter(printerId: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, 'printers', printerId));
}
