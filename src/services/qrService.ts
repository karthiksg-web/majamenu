import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import { generatePublicCode } from '@/lib/utils';
import type { QRCodeRecord } from '@/types';

export async function fetchMenuQrCodes(
  menuId: string,
  restaurantId?: string
): Promise<QRCodeRecord[]> {
  const db = getFirebaseDb();
  const constraints = [where('menuId', '==', menuId)];
  if (restaurantId) constraints.push(where('restaurantId', '==', restaurantId));
  const q = query(collection(db, 'qr_codes'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as QRCodeRecord)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function fetchRestaurantQrCodes(restaurantId: string): Promise<QRCodeRecord[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, 'qr_codes'), where('restaurantId', '==', restaurantId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as QRCodeRecord)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function fetchQrByCode(publicCode: string): Promise<QRCodeRecord | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'qr_codes', publicCode));
  return snap.exists() ? (snap.data() as QRCodeRecord) : null;
}

export async function ensurePermanentQrCode(params: {
  menuId: string;
  restaurantId: string;
  restaurantSlug: string;
  menuSlug: string;
  label?: string;
}): Promise<QRCodeRecord> {
  const existing = await fetchMenuQrCodes(params.menuId, params.restaurantId);
  const primary = existing.find((q) => !q.isRevoked);
  if (primary && !params.label) {
    return primary;
  }

  const db = getFirebaseDb();
  const publicCode = generatePublicCode(10);
  const now = Date.now();
  const record: QRCodeRecord = {
    publicCode,
    menuId: params.menuId,
    restaurantId: params.restaurantId,
    restaurantSlug: params.restaurantSlug,
    menuSlug: params.menuSlug,
    label: params.label?.trim() || 'Primary Menu QR',
    isRevoked: false,
    scanCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'qr_codes', publicCode), record);
  return record;
}

export async function setQrRevoked(publicCode: string, isRevoked: boolean): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'qr_codes', publicCode), {
    isRevoked,
    updatedAt: Date.now(),
  });
}

export async function recordQrVisit(publicCode: string): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'qr_codes', publicCode), {
    scanCount: increment(1),
    updatedAt: Date.now(),
  }).catch(() => {});
}
