import { createContext, useContext, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useOrderAlertEngine, type OrderAlertsState } from '@/hooks/useOrderAlertEngine';

const OrderAlertContext = createContext<OrderAlertsState | null>(null);

export function OrderAlertProvider({ children }: { children: ReactNode }) {
  const { activeRestaurant } = useAuth();
  const location = useLocation();
  // Monitor live QR orders across all owner dashboard routes (/app/*), skipping /admin.
  const enabled = location.pathname.startsWith('/app') && Boolean(activeRestaurant?.id);

  const state = useOrderAlertEngine({
    restaurantId: activeRestaurant?.id,
    enabled,
    ordersRoute: '/app/orders',
  });

  return <OrderAlertContext.Provider value={state}>{children}</OrderAlertContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalOrderAlerts(): OrderAlertsState | null {
  return useContext(OrderAlertContext);
}
