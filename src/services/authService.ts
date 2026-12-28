import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from './firebase';
import { generateRegistrationNumber } from '@/lib/utils';
import type { UserProfile } from '@/types';

export interface RegisterPayload {
  displayName: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  user: User;
  profile: UserProfile;
}

/**
 * Normalizes a registration number or email identifier for login.
 */
function looksLikeEmail(value: string): boolean {
  return value.includes('@');
}

export async function resolveEmailFromIdentifier(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (looksLikeEmail(trimmed)) {
    return trimmed.toLowerCase();
  }
  const normalizedReg = trimmed.toUpperCase();
  const db = getFirebaseDb();
  const lookupSnap = await getDoc(doc(db, 'registration_numbers', normalizedReg));
  if (!lookupSnap.exists()) {
    throw new Error('No account found for that registration number. Please check and try again.');
  }
  const data = lookupSnap.data() as { email?: string };
  if (!data.email) {
    throw new Error('Registration number lookup is incomplete. Please sign in with your email.');
  }
  return data.email;
}

export async function registerOwner({ displayName, email, password }: RegisterPayload): Promise<RegisterResult> {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  const normalizedEmail = email.trim().toLowerCase();

  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  const user = credential.user;

  await updateProfile(user, { displayName: displayName.trim() });

  // Generate a unique registration number (retry once if collision ever occurs)
  let registrationNumber = generateRegistrationNumber();
  const existing = await getDoc(doc(db, 'registration_numbers', registrationNumber));
  if (existing.exists()) {
    registrationNumber = generateRegistrationNumber();
  }

  const now = Date.now();
  const profile: UserProfile = {
    uid: user.uid,
    email: normalizedEmail,
    displayName: displayName.trim(),
    registrationNumber,
    role: 'owner',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', user.uid), profile);
  batch.set(doc(db, 'registration_numbers', registrationNumber), {
    registrationNumber,
    email: normalizedEmail,
    ownerId: user.uid,
    createdAt: now,
  });
  await batch.commit();

  // Send email verification (non-blocking if SMTP/template isn't customized yet)
  sendEmailVerification(user).catch(() => {});

  return { user, profile };
}

export async function loginWithIdentifier(identifier: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  const email = await resolveEmailFromIdentifier(identifier);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export interface GoogleSignInResult {
  user: User;
  profile: UserProfile;
  isNewUser: boolean;
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credential = await signInWithPopup(auth, provider);
  const user = credential.user;

  const existingSnap = await getDoc(doc(db, 'users', user.uid));
  if (existingSnap.exists()) {
    return {
      user,
      profile: existingSnap.data() as UserProfile,
      isNewUser: false,
    };
  }

  let registrationNumber = generateRegistrationNumber();
  const regCheck = await getDoc(doc(db, 'registration_numbers', registrationNumber));
  if (regCheck.exists()) {
    registrationNumber = generateRegistrationNumber();
  }

  const now = Date.now();
  const normalizedEmail = (user.email ?? '').trim().toLowerCase();
  const profile: UserProfile = {
    uid: user.uid,
    email: normalizedEmail,
    displayName: (user.displayName ?? normalizedEmail.split('@')[0] ?? 'Owner').trim(),
    registrationNumber,
    role: 'owner',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', user.uid), profile);
  if (normalizedEmail) {
    batch.set(doc(db, 'registration_numbers', registrationNumber), {
      registrationNumber,
      email: normalizedEmail,
      ownerId: user.uid,
      createdAt: now,
    });
  }
  await batch.commit();

  return { user, profile, isNewUser: true };
}

export async function logoutUser(): Promise<void> {
  if (!isFirebaseConfigured) return;
  await signOut(getFirebaseAuth());
}

export async function requestPasswordReset(identifier: string): Promise<string> {
  const auth = getFirebaseAuth();
  const email = await resolveEmailFromIdentifier(identifier);
  await sendPasswordResetEmail(auth, email);
  return email;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured) return null;
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function updateUserDisplayName(uid: string, displayName: string): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'users', uid),
    { displayName: displayName.trim(), updatedAt: Date.now() },
    { merge: true }
  );
  const auth = getFirebaseAuth();
  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: displayName.trim() });
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(getFirebaseAuth(), callback);
}
