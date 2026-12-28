import {
  collection,
  deleteDoc,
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

  // Fast, security-rule-safe direct lookup via the public `slugs/{slug}` index doc
  const slugSnap = await getDoc(doc(db, 'slugs', slug));
  if (slugSnap.exists()) {
    const { restaurantId } = slugSnap.data() as { restaurantId?: string };
    if (restaurantId) {
      const restSnap = await getDoc(doc(db, 'restaurants', restaurantId));
      return restSnap.exists() ? (restSnap.data() as Restaurant) : null;
    }
  }

  // Fallback for any legacy restaurant created without a slug reservation doc
  const q = query(
    collection(db, 'restaurants'),
    where('slug', '==', slug),
    where('isSuspended', '==', false),
    limit(1)
  );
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
  payload: { email: string; displayName: string; role: StaffPermissionRole; restaurantName?: string }
): Promise<RestaurantMember> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, 'restaurant_members'));
  const member: RestaurantMember = {
    id: ref.id,
    restaurantId,
    restaurantName: payload.restaurantName,
    email: payload.email.trim().toLowerCase(),
    displayName: payload.displayName.trim(),
    role: payload.role,
    status: 'invited',
    createdAt: Date.now(),
  };
  await setDoc(ref, member);
  return member;
}

export async function fetchMyStaffMemberships(
  userId: string,
  email: string
): Promise<{ active: RestaurantMember[]; invites: RestaurantMember[] }> {
  const db = getFirebaseDb();
  const normalizedEmail = email.trim().toLowerCase();
  const [byUserSnap, byEmailSnap] = await Promise.all([
    getDocs(query(collection(db, 'restaurant_members'), where('userId', '==', userId))),
    normalizedEmail
      ? getDocs(query(collection(db, 'restaurant_members'), where('email', '==', normalizedEmail)))
      : Promise.resolve(null),
  ]);

  const activeMap = new Map<string, RestaurantMember>();
  const invitesMap = new Map<string, RestaurantMember>();

  const ingest = (member: RestaurantMember) => {
    if (member.status === 'active') activeMap.set(member.id, member);
    else if (member.status === 'invited') invitesMap.set(member.id, member);
  };

  byUserSnap.docs.forEach((d) => ingest(d.data() as RestaurantMember));
  byEmailSnap?.docs.forEach((d) => ingest(d.data() as RestaurantMember));

  return {
    active: Array.from(activeMap.values()),
    invites: Array.from(invitesMap.values()),
  };
}

/**
 * Claims an owner-issued invite into the deterministic `{restaurantId}_{uid}` membership doc
 * enforced by Firestore Security Rules (cannot escalate role).
 */
export async function acceptStaffInvite(
  invite: RestaurantMember,
  user: { uid: string; email: string; displayName: string }
): Promise<RestaurantMember> {
  const db = getFirebaseDb();
  const activeId = `${invite.restaurantId}_${user.uid}`;
  const activeMember: RestaurantMember = {
    id: activeId,
    restaurantId: invite.restaurantId,
    restaurantName: invite.restaurantName,
    userId: user.uid,
    sourceInviteId: invite.id,
    email: user.email.trim().toLowerCase(),
    displayName: user.displayName.trim() || invite.displayName,
    role: invite.role,
    status: 'active',
    createdAt: Date.now(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'restaurant_members', activeId), activeMember);
  batch.update(doc(db, 'restaurant_members', invite.id), {
    status: 'claimed',
    userId: user.uid,
  });
  await batch.commit();
  return activeMember;
}

export async function updateStaffMemberRole(
  memberId: string,
  role: StaffPermissionRole
): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(doc(db, 'restaurant_members', memberId), { role });
}

export async function revokeStaffMember(memberId: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, 'restaurant_members', memberId));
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
