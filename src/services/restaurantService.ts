import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  orderBy,
  limit,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import { slugify } from '@/lib/utils';
import type {
  BusinessType,
  Restaurant,
  RestaurantAppearance,
  RestaurantMember,
  StaffPermissionRole,
} from '@/types';

export const DEFAULT_APPEARANCE: RestaurantAppearance = {
  theme: 'classic',
  primaryColor: '#2B2A7B',
  backgroundColor: '#F8FAFC',
  fontPairing: 'modern',
  cardLayout: 'list',
  imageAspectRatio: 'square',
};

export interface CreateRestaurantInput {
  ownerId: string;
  registrationNumber: string;
  name: string;
  slug: string;
  businessType: BusinessType;
  description: string;
  phone: string;
  whatsapp?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  currency: string;
  openingHours?: string;
  logoUrl?: string;
  coverUrl?: string;
}

export async function isSlugAvailable(rawSlug: string, currentRestaurantId?: string): Promise<boolean> {
  const slug = slugify(rawSlug);
  if (!slug || slug.length < 3) return false;
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'slugs', slug));
  if (!snap.exists()) return true;
  const data = snap.data() as { restaurantId: string };
  return Boolean(currentRestaurantId && data.restaurantId === currentRestaurantId);
}

export async function fetchOwnerRestaurants(ownerId: string): Promise<Restaurant[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, 'restaurants'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Restaurant);
}

export async function fetchRestaurantById(restaurantId: string): Promise<Restaurant | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'restaurants', restaurantId));
  return snap.exists() ? (snap.data() as Restaurant) : null;
}

export async function fetchRestaurantBySlug(rawSlug: string): Promise<Restaurant | null> {
  const slug = slugify(rawSlug);
  const db = getFirebaseDb();
  const q = query(collection(db, 'restaurants'), where('slug', '==', slug), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as Restaurant;
}

export async function createRestaurant(input: CreateRestaurantInput): Promise<Restaurant> {
  const db = getFirebaseDb();
  const slug = slugify(input.slug || input.name);
  if (slug.length < 3) {
    throw new Error('Public URL slug must be at least 3 characters.');
  }

  const available = await isSlugAvailable(slug);
  if (!available) {
    throw new Error(`The public link "${slug}" is already taken. Please choose another slug.`);
  }

  const restaurantRef = doc(collection(db, 'restaurants'));
  const now = Date.now();
  const restaurant: Restaurant = {
    id: restaurantRef.id,
    ownerId: input.ownerId,
    registrationNumber: input.registrationNumber,
    name: input.name.trim(),
    slug,
    businessType: input.businessType,
    description: input.description.trim(),
    logoUrl: input.logoUrl,
    coverUrl: input.coverUrl,
    phone: input.phone.trim(),
    whatsapp: input.whatsapp?.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    country: input.country.trim(),
    timezone: input.timezone || 'Asia/Kolkata',
    currency: input.currency || 'INR',
    openingHours: input.openingHours?.trim(),
    appearance: DEFAULT_APPEARANCE,
    isSuspended: false,
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(restaurantRef, restaurant);
  batch.set(doc(db, 'slugs', slug), {
    slug,
    restaurantId: restaurant.id,
    ownerId: input.ownerId,
    createdAt: now,
  });
  await batch.commit();
  return restaurant;
}

export async function updateRestaurant(
  restaurantId: string,
  updates: Partial<Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'isSuspended'>>
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'restaurants', restaurantId), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function updateRestaurantAppearance(
  restaurantId: string,
  appearance: RestaurantAppearance
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'restaurants', restaurantId), {
    appearance,
    updatedAt: Date.now(),
  });
}

export async function fetchRestaurantStaff(restaurantId: string): Promise<RestaurantMember[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, 'restaurant_members'), where('restaurantId', '==', restaurantId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as RestaurantMember);
}

export async function inviteStaffMember(
  restaurantId: string,
  payload: { email: string; displayName: string; role: StaffPermissionRole }
): Promise<RestaurantMember> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'restaurant_members'));
  const member: RestaurantMember = {
    id: ref.id,
    restaurantId,
    email: payload.email.trim().toLowerCase(),
    displayName: payload.displayName.trim(),
    role: payload.role,
    status: 'invited',
    createdAt: Date.now(),
  };
  await setDoc(ref, member);
  return member;
}

export async function fetchAllRestaurantsForAdmin(): Promise<Restaurant[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, 'restaurants'), orderBy('createdAt', 'desc'), limit(200));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Restaurant);
}

export async function setRestaurantSuspended(restaurantId: string, isSuspended: boolean): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'restaurants', restaurantId), {
    isSuspended,
    updatedAt: Date.now(),
  });
}
