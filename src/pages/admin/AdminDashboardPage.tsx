import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ShieldCheck } from 'lucide-react';
import { fetchAllRestaurantsForAdmin, setRestaurantSuspended } from '@/services/restaurantService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const restaurantsQuery = useQuery({
    queryKey: ['adminRestaurants'],
    queryFn: fetchAllRestaurantsForAdmin,
  });

  const list = restaurantsQuery.data ?? [];
  const suspendedCount = list.filter((r) => r.isSuspended).length;

  const toggleSuspend = async (id: string, currentlySuspended: boolean) => {
    try {
      await setRestaurantSuspended(id, !currentlySuspended);
      toast.success(!currentlySuspended ? 'Account suspended.' : 'Account restored.');
      void queryClient.invalidateQueries({ queryKey: ['adminRestaurants'] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Superadmin Console</h1>
          <p className="text-sm text-slate-600">
            Protected by server-side Firebase custom claim (<code>superadmin == true</code>).
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-slate-500">Registered Businesses</p>
            <p className="mt-1 font-display text-3xl font-bold">{list.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-slate-500">Active Businesses</p>
            <p className="mt-1 font-display text-3xl font-bold text-emerald-700">
              {list.length - suspendedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-slate-500">Suspended</p>
            <p className="mt-1 font-display text-3xl font-bold text-red-700">{suspendedCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Restaurants</CardTitle>
        </CardHeader>
        <CardContent>
          {restaurantsQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Loading accounts...</p>
          ) : list.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No businesses registered yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {list.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{r.name}</span>
                      <Badge variant={r.isSuspended ? 'danger' : 'success'}>
                        {r.isSuspended ? 'Suspended' : 'Active'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      /r/{r.slug} · {r.city || '—'} · Reg: {r.registrationNumber || '—'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={r.isSuspended ? 'default' : 'outline'}
                    onClick={() => void toggleSuspend(r.id, r.isSuspended)}
                  >
                    {r.isSuspended ? 'Restore Account' : 'Suspend'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
