import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { isFirebaseConfigured } from '@/services/firebase';
import { fetchUserProfile, logoutUser, subscribeToAuth } from '@/services/authService';
import { fetchOwnerRestaurants } from '@/services/restaurantService';
import type { Restaurant, UserProfile } from '@/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  restaurants: Restaurant[];
  activeRestaurant: Restaurant | null;
  loading: boolean;
  isConfigured: boolean;
  isSuperAdmin: boolean;
  refreshProfile: () => Promise<void>;
  refreshRestaurants: () => Promise<Restaurant[]>;
  setActiveRestaurantId: (id: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [activeRestaurantId, setActiveRestaurantIdState] = useState<string | null>(
    () => localStorage.getItem('menumedia_active_restaurant_id')
  );
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  const loadUserContext = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setRestaurants([]);
      setIsSuperAdmin(false);
      setLoading(false);
      return;
    }

    try {
      const [userProfile, ownedRestaurants, tokenResult] = await Promise.all([
        fetchUserProfile(firebaseUser.uid),
        fetchOwnerRestaurants(firebaseUser.uid).catch(() => [] as Restaurant[]),
        firebaseUser.getIdTokenResult().catch(() => null),
      ]);
      setProfile(userProfile);
      setRestaurants(ownedRestaurants);
      setIsSuperAdmin(tokenResult?.claims?.superadmin === true);

      if (ownedRestaurants.length > 0) {
        const stored = localStorage.getItem('menumedia_active_restaurant_id');
        const valid = ownedRestaurants.find((r) => r.id === stored);
        const chosen = valid ? valid.id : ownedRestaurants[0].id;
        setActiveRestaurantIdState(chosen);
        localStorage.setItem('menumedia_active_restaurant_id', chosen);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsubscribe = subscribeToAuth((firebaseUser) => {
      setUser(firebaseUser);
      setLoading(true);
      void loadUserContext(firebaseUser);
    });
    return unsubscribe;
  }, [loadUserContext]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const p = await fetchUserProfile(user.uid);
    setProfile(p);
  }, [user]);

  const refreshRestaurants = useCallback(async (): Promise<Restaurant[]> => {
    if (!user) return [];
    const list = await fetchOwnerRestaurants(user.uid);
    setRestaurants(list);
    if (list.length > 0 && !list.some((r) => r.id === activeRestaurantId)) {
      setActiveRestaurantIdState(list[0].id);
      localStorage.setItem('menumedia_active_restaurant_id', list[0].id);
    }
    return list;
  }, [user, activeRestaurantId]);

  const setActiveRestaurantId = useCallback((id: string) => {
    setActiveRestaurantIdState(id);
    localStorage.setItem('menumedia_active_restaurant_id', id);
  }, []);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
    setRestaurants([]);
    setActiveRestaurantIdState(null);
    localStorage.removeItem('menumedia_active_restaurant_id');
  }, []);

  const activeRestaurant =
    restaurants.find((r) => r.id === activeRestaurantId) ?? restaurants[0] ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        restaurants,
        activeRestaurant,
        loading,
        isConfigured: isFirebaseConfigured,
        isSuperAdmin,
        refreshProfile,
        refreshRestaurants,
        setActiveRestaurantId,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
