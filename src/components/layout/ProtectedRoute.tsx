import { Navigate, useLocation, Link } from 'react-router-dom';
import { Loader2, Settings2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function ProtectedRoute({
  children,
  requireSuperAdmin = false,
}: {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}) {
  const { user, loading, isConfigured, isSuperAdmin } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-lg">
          <CardContent className="space-y-4 pt-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Settings2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Firebase Connection Pending</h1>
            <p className="text-sm text-slate-600">
              The dashboard interface is ready, but Firebase credentials have not been added yet.
              To enable real sign-in, restaurant saving, image uploads, and QR codes, copy{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.example</code> to{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env</code> and fill in
              your Firebase project keys.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/">
                <Button variant="outline">Back to Home</Button>
              </Link>
              <Link to="/how-it-works">
                <Button>How Maja Menu Works</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Loading your workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md text-center">
          <CardContent className="space-y-4 pt-6">
            <h1 className="text-xl font-bold text-slate-900">Restricted Area</h1>
            <p className="text-sm text-slate-600">
              Platform superadmin access requires a verified server-side Firebase custom claim.
            </p>
            <Link to="/app">
              <Button>Return to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
