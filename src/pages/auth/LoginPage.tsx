import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { loginWithIdentifier, requestPasswordReset } from '@/services/authService';
import { isFirebaseConfigured } from '@/services/firebase';

export function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError('Please enter your registration number (or email) and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithIdentifier(identifier, password);
      toast.success('Welcome back to MenuMedia!');
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed. Please verify your details.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    if (!identifier.trim()) {
      setError('Enter your email or registration number first to send a password reset link.');
      return;
    }
    setResetting(true);
    try {
      const sentEmail = await requestPasswordReset(identifier);
      toast.success(`Password reset link sent to ${sentEmail}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">Sign in to MenuMedia</CardTitle>
          <CardDescription>
            Use your unique <strong>Registration Number</strong> or email address.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isFirebaseConfigured && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Firebase credentials are not configured yet. Add <code>VITE_FIREBASE_*</code> keys in{' '}
              <code>.env</code> to enable real sign-in.
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="identifier">Registration Number or Email</Label>
              <Input
                id="identifier"
                placeholder="MM-2026-AB12CD or owner@restaurant.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => void handleReset()}
                  disabled={resetting}
                  className="text-xs font-medium text-brand-600 hover:underline disabled:opacity-50"
                >
                  {resetting ? 'Sending...' : 'Forgot password?'}
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" loading={submitting} disabled={!isFirebaseConfigured}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to MenuMedia?{' '}
            <Link to="/signup" className="font-semibold text-brand-600 hover:underline">
              Create a free account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
