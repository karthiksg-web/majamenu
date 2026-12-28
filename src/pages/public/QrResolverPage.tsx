import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, QrCode, XCircle } from 'lucide-react';
import { fetchQrByCode, recordQrVisit } from '@/services/qrService';
import { isFirebaseConfigured } from '@/services/firebase';
import { PublicMenuPage } from './PublicMenuPage';

export function QrResolverPage() {
  const { qrCodeId } = useParams<{ qrCodeId: string }>();

  const qrQuery = useQuery({
    queryKey: ['qrResolve', qrCodeId],
    queryFn: () => fetchQrByCode(qrCodeId!),
    enabled: isFirebaseConfigured && Boolean(qrCodeId),
  });

  useEffect(() => {
    if (qrQuery.data && !qrQuery.data.isRevoked) {
      void recordQrVisit(qrQuery.data.publicCode);
    }
  }, [qrQuery.data]);

  if (!isFirebaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-8">
          <QrCode className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="text-lg font-bold text-slate-900">QR Resolution Pending Setup</h1>
          <p className="text-sm text-slate-600">
            Configure your Firebase project credentials in <code>.env</code> to activate permanent QR
            redirects.
          </p>
        </div>
      </div>
    );
  }

  if (qrQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Opening menu...
        </div>
      </div>
    );
  }

  if (!qrQuery.data || qrQuery.data.isRevoked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <XCircle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="text-xl font-bold text-slate-900">Invalid or Revoked QR Code</h1>
          <p className="text-sm text-slate-600">
            This QR code is no longer active. Please ask the restaurant staff for their latest menu
            QR code.
          </p>
          <Link to="/" className="inline-block text-xs font-medium text-brand-600 hover:underline">
            Maja Menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PublicMenuPage
      forcedRestaurantSlug={qrQuery.data.restaurantSlug}
      forcedMenuSlug={qrQuery.data.menuSlug}
      forcedMenuId={qrQuery.data.menuId}
      qrCode={qrQuery.data.publicCode}
    />
  );
}
