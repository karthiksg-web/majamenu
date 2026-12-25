import { AlertTriangle } from 'lucide-react';
import { isFirebaseConfigured } from '@/services/firebase';

export function FirebaseBanner() {
  if (isFirebaseConfigured) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <span className="font-medium">Firebase setup pending:</span>
        <span>
          Add your <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">VITE_FIREBASE_*</code>{' '}
          variables in <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">.env</code> (see{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">.env.example</code>) to enable live
          authentication, menu saving, image uploads, and QR resolution.
        </span>
      </div>
    </div>
  );
}
