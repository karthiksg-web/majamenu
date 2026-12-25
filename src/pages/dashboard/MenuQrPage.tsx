import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeCanvas } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Plus,
  QrCode,
  RefreshCcw,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchMenuById } from '@/services/menuService';
import { ensurePermanentQrCode, fetchMenuQrCodes, setQrRevoked } from '@/services/qrService';
import { getPublicQrUrl } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Label } from '@/components/ui/FormControls';

export function MenuQrPage() {
  const { menuId } = useParams<{ menuId: string }>();
  const { activeRestaurant } = useAuth();
  const queryClient = useQueryClient();
  const qrCanvasRef = useRef<HTMLDivElement | null>(null);

  const [includeLogo, setIncludeLogo] = useState(true);
  const [newLabel, setNewLabel] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const menuQuery = useQuery({
    queryKey: ['menu', menuId],
    queryFn: () => fetchMenuById(menuId!),
    enabled: Boolean(menuId),
  });

  const qrQuery = useQuery({
    queryKey: ['qrCodes', menuId],
    queryFn: () => fetchMenuQrCodes(menuId!),
    enabled: Boolean(menuId),
  });

  const createQrMutation = useMutation({
    mutationFn: (label?: string) =>
      ensurePermanentQrCode({
        menuId: menuId!,
        restaurantId: activeRestaurant!.id,
        restaurantSlug: activeRestaurant!.slug,
        menuSlug: menuQuery.data!.slug,
        label,
      }),
    onSuccess: (created) => {
      toast.success(`QR code "${created.label}" ready!`);
      setSelectedCode(created.publicCode);
      setNewLabel('');
      void queryClient.invalidateQueries({ queryKey: ['qrCodes', menuId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to generate QR.'),
  });

  const menu = menuQuery.data;
  const qrCodes = qrQuery.data ?? [];
  const activeQr = qrCodes.find((q) => q.publicCode === selectedCode) ?? qrCodes[0] ?? null;

  const qrUrl = activeQr ? getPublicQrUrl(activeQr.publicCode) : '';
  const isLocalhost = qrUrl.includes('localhost') || qrUrl.includes('127.0.0.1');

  const downloadPng = () => {
    const canvas = qrCanvasRef.current?.querySelector('canvas');
    if (!canvas || !activeQr) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRestaurant?.slug ?? 'menu'}-${menu?.slug ?? 'qr'}-${activeQr.publicCode}.png`;
    a.click();
    toast.success('High-resolution PNG downloaded!');
  };

  const downloadPdf = () => {
    const canvas = qrCanvasRef.current?.querySelector('canvas');
    if (!canvas || !activeQr || !activeRestaurant || !menu) return;
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });

    pdf.setFillColor(43, 42, 123);
    pdf.rect(0, 0, 148, 28, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(18);
    pdf.text(activeRestaurant.name, 74, 15, { align: 'center' });
    pdf.setFontSize(10);
    pdf.text(menu.name, 74, 22, { align: 'center' });

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(14);
    pdf.text('Scan to View Our Menu', 74, 48, { align: 'center' });

    pdf.addImage(imgData, 'PNG', 32, 56, 84, 84);

    pdf.setFontSize(10);
    pdf.setTextColor(71, 85, 105);
    pdf.text(activeQr.label, 74, 150, { align: 'center' });
    pdf.setFontSize(8);
    pdf.text(qrUrl, 74, 158, { align: 'center' });
    pdf.setFontSize(9);
    pdf.setTextColor(43, 42, 123);
    pdf.text('Powered by MenuMedia — Your menu. One scan away.', 74, 192, { align: 'center' });

    pdf.save(`${activeRestaurant.slug}-${menu.slug}-qr-stand.pdf`);
    toast.success('Print-ready PDF downloaded!');
  };

  if (!menu || !activeRestaurant) {
    return <p className="py-10 text-center text-sm text-slate-500">Loading QR manager...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/app/menus/${menu.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Menu Editor
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">QR Code — {menu.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Permanent QR URLs never change when you edit dishes, prices, or menu names.
        </p>
      </div>

      {isLocalhost && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Heads up:</strong> This QR currently points to a local development URL. Set{' '}
          <code className="rounded bg-amber-100 px-1">VITE_PUBLIC_APP_URL</code> to your production
          domain before printing physical table stickers.
        </div>
      )}

      {!activeQr ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <QrCode className="h-12 w-12 text-brand-300" />
            <h2 className="text-lg font-semibold text-slate-900">Generate permanent QR code</h2>
            <p className="max-w-md text-sm text-slate-600">
              Create your stable QR code once. Even if you pause or reactivate this menu later, the
              same QR code continues working.
            </p>
            <Button
              size="lg"
              loading={createQrMutation.isPending}
              onClick={() => createQrMutation.mutate(undefined)}
            >
              Generate Permanent QR
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Preview & Download */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>{activeQr.label}</CardTitle>
              <CardDescription>Test on Android &amp; iPhone cameras before printing.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-5">
              <div
                ref={qrCanvasRef}
                className="rounded-2xl border-2 border-slate-200 bg-white p-6 shadow-sm"
              >
                <QRCodeCanvas
                  value={qrUrl}
                  size={240}
                  level="H"
                  includeMargin
                  imageSettings={
                    includeLogo
                      ? {
                          src: activeRestaurant.logoUrl || '/images/logo-circle.png',
                          height: 44,
                          width: 44,
                          excavate: true,
                        }
                      : undefined
                  }
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={includeLogo}
                  onChange={(e) => setIncludeLogo(e.target.checked)}
                />
                Include center logo (Error correction: High)
              </label>

              <div className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-700">
                  {qrUrl}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(qrUrl);
                    toast.success('QR URL copied!');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <a href={`/qr/${activeQr.publicCode}`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="ghost">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>

              <div className="grid w-full grid-cols-2 gap-3">
                <Button onClick={downloadPng}>
                  <Download className="h-4 w-4" />
                  Download PNG
                </Button>
                <Button variant="outline" onClick={downloadPdf}>
                  <FileText className="h-4 w-4" />
                  Print PDF (A5)
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* All QR Labels (Table 1, Entrance, etc.) */}
          <div className="space-y-6 lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle>Create Additional QR Label</CardTitle>
                <CardDescription>
                  Optional labels like “Table 1”, “Table 2”, or “Takeaway Counter”.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newLabel.trim()) return;
                    createQrMutation.mutate(newLabel.trim());
                  }}
                  className="flex gap-2"
                >
                  <div className="flex-1">
                    <Label htmlFor="qr-label" className="sr-only">
                      QR Label
                    </Label>
                    <Input
                      id="qr-label"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="e.g. Table 1 or Main Entrance"
                    />
                  </div>
                  <Button type="submit" loading={createQrMutation.isPending}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Generated QR Codes ({qrCodes.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {qrCodes.map((qr) => (
                  <div
                    key={qr.publicCode}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 ${
                      qr.publicCode === activeQr.publicCode
                        ? 'border-brand-300 bg-brand-50/50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCode(qr.publicCode)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">{qr.label}</span>
                        <Badge variant={qr.isRevoked ? 'danger' : 'success'}>
                          {qr.isRevoked ? 'Revoked' : 'Active'}
                        </Badge>
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">
                        /qr/{qr.publicCode} · {qr.scanCount} visits
                      </p>
                    </button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        void setQrRevoked(qr.publicCode, !qr.isRevoked).then(() => {
                          toast.success(qr.isRevoked ? 'QR restored.' : 'QR revoked.');
                          void queryClient.invalidateQueries({ queryKey: ['qrCodes', menuId] });
                        });
                      }}
                    >
                      <RefreshCcw className="h-3.5 w-3.5" />
                      {qr.isRevoked ? 'Restore' : 'Revoke'}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
