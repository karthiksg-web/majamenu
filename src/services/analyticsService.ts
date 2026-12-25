import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { format } from 'date-fns';
import { getFirebaseDb } from './firebase';
import type { MenuViewRecord } from '@/types';

export async function recordMenuView(params: {
  restaurantId: string;
  menuId: string;
  qrCode?: string;
}): Promise<void> {
  try {
    const db = getFirebaseDb();
    const record: Omit<MenuViewRecord, 'id'> = {
      restaurantId: params.restaurantId,
      menuId: params.menuId,
      qrCode: params.qrCode ?? '',
      dateKey: format(new Date(), 'yyyy-MM-dd'),
      createdAt: Date.now(),
    };
    await addDoc(collection(db, 'menu_views'), record);
  } catch {
    // Analytics must never interrupt the customer menu experience.
  }
}

export async function fetchRestaurantViews(restaurantId: string): Promise<MenuViewRecord[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, 'menu_views'), where('restaurantId', '==', restaurantId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuViewRecord, 'id'>) }));
}
