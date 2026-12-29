import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bluetooth,
  ChefHat,
  Edit3,
  Eye,
  Info,
  Plus,
  Printer,
  Receipt,
  Trash2,
  Usb,
  Wifi,
  Wine,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  createPrinter,
  deletePrinter,
  fetchRestaurantPrinters,
  updatePrinter,
} from '@/services/printerService';
import { buildTicketLines, createSampleTicket, getLineWidth } from '@/lib/escpos';
import {
  getBrowserHardwareSupport,
  pairBluetoothPrinter,
  pairUsbPrinter,
  printTicketToPrinter,
} from '@/lib/thermalPrint';
import type {
  PrinterConnectionType,
  PrinterRole,
  ThermalPaperWidth,
  ThermalPrinter,
} from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, Switch } from '@/components/ui/Badge';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const ROLE_META: Record<
  PrinterRole,
  { label: string; description: string; badgeVariant: 'brand' | 'warning' | 'info' | 'success' | 'default' }
> = {
  both: {
    label: 'Bill + KOT (1 Printer)',
    description: 'Prints Main Receipt Bill + Kitchen KOT on the same printer',
    badgeVariant: 'success',
  },
  owner: {
    label: 'Owner Receipt',
    description: 'Full bill with prices, GST, total & branding',
    badgeVariant: 'brand',
  },
  kitchen: {
    label: 'Kitchen KOT',
    description: 'Order ticket with big dish quantities & notes',
    badgeVariant: 'warning',
  },
  bar: {
    label: 'Bar / Drinks KOT',
    description: 'Beverage station order ticket',
    badgeVariant: 'info',
  },
  other: {
    label: 'Other Station',
    description: 'Custom station printer',
    badgeVariant: 'default',
  },
};

const CONNECTION_LABELS: Record<PrinterConnectionType, string> = {
  browser: 'Browser / System Print',
  webusb: 'Direct USB (WebUSB ESC/POS)',
  webbluetooth: 'Bluetooth (Web Bluetooth)',
  network: 'LAN / Wi-Fi (HTTP Bridge)',
};

function RoleIcon({ role, className }: { role: PrinterRole; className?: string }) {
  if (role === 'owner') return <Receipt className={className} />;
  if (role === 'kitchen') return <ChefHat className={className} />;
  if (role === 'bar') return <Wine className={className} />;
  return <Printer className={className} />;
}

function ConnectionIcon({ type, className }: { type: PrinterConnectionType; className?: string }) {
  if (type === 'webusb') return <Usb className={className} />;
  if (type === 'webbluetooth') return <Bluetooth className={className} />;
  if (type === 'network') return <Wifi className={className} />;
  return <Printer className={className} />;
}

export function PrintersPage() {
  const { activeRestaurant } = useAuth();
  const queryClient = useQueryClient();
  const hwSupport = useMemo(() => getBrowserHardwareSupport(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<ThermalPrinter | null>(null);
  const [previewPrinter, setPreviewPrinter] = useState<ThermalPrinter | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ThermalPrinter | null>(null);
  const [printingId, setPrintingId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<PrinterRole>('owner');
  const [connectionType, setConnectionType] = useState<PrinterConnectionType>('browser');
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(80);
  const [isDefault, setIsDefault] = useState(true);
  const [copies, setCopies] = useState(1);
  const [autoCut, setAutoCut] = useState(true);
  const [openCashDrawer, setOpenCashDrawer] = useState(false);
  const [showPricesOnKitchen, setShowPricesOnKitchen] = useState(false);
  const [categoryFilterText, setCategoryFilterText] = useState('');
  const [usbVendorId, setUsbVendorId] = useState<number | undefined>();
  const [usbProductId, setUsbProductId] = useState<number | undefined>();
  const [bluetoothDeviceName, setBluetoothDeviceName] = useState('');
  const [networkHost, setNetworkHost] = useState('');
  const [networkPort, setNetworkPort] = useState(9100);
  const [bridgeUrl, setBridgeUrl] = useState('http://localhost:9191/print');
  const [headerNote, setHeaderNote] = useState('');
  const [footerNote, setFooterNote] = useState('Thank you! Visit again.');

  const printersQuery = useQuery({
    queryKey: ['printers', activeRestaurant?.id],
    queryFn: () => fetchRestaurantPrinters(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['printers', activeRestaurant?.id] });
  };

  const openPresetModal = (presetRole: PrinterRole) => {
    setEditingPrinter(null);
    setRole(presetRole);
    setName(
      presetRole === 'both'
        ? 'Main Counter Printer (Bill + KOT)'
        : presetRole === 'owner'
          ? 'Owner Counter Printer'
          : presetRole === 'kitchen'
            ? 'Main Kitchen KOT Printer'
            : presetRole === 'bar'
              ? 'Beverage Bar Printer'
              : 'Thermal Printer'
    );
    setConnectionType('browser');
    setPaperWidth(presetRole === 'owner' || presetRole === 'both' ? 80 : 58);
    setIsDefault(true);
    setCopies(1);
    setAutoCut(true);
    setOpenCashDrawer(false);
    setShowPricesOnKitchen(false);
    setCategoryFilterText(presetRole === 'bar' ? 'Beverages, Juices' : '');
    setUsbVendorId(undefined);
    setUsbProductId(undefined);
    setBluetoothDeviceName('');
    setNetworkHost('');
    setNetworkPort(9100);
    setBridgeUrl('http://localhost:9191/print');
    setHeaderNote('');
    setFooterNote('Thank you! Visit again.');
    setModalOpen(true);
  };

  const openEditModal = (printer: ThermalPrinter) => {
    setEditingPrinter(printer);
    setName(printer.name);
    setRole(printer.role);
    setConnectionType(printer.connectionType);
    setPaperWidth(printer.paperWidth);
    setIsDefault(printer.isDefault);
    setCopies(printer.copies);
    setAutoCut(printer.autoCut);
    setOpenCashDrawer(printer.openCashDrawer);
    setShowPricesOnKitchen(printer.showPricesOnKitchen);
    setCategoryFilterText((printer.categoryFilterNames ?? []).join(', '));
    setUsbVendorId(printer.usbVendorId);
    setUsbProductId(printer.usbProductId);
    setBluetoothDeviceName(printer.bluetoothDeviceName ?? '');
    setNetworkHost(printer.networkHost ?? '');
    setNetworkPort(printer.networkPort ?? 9100);
    setBridgeUrl(printer.bridgeUrl ?? 'http://localhost:9191/print');
    setHeaderNote(printer.headerNote ?? '');
    setFooterNote(printer.footerNote ?? '');
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!activeRestaurant) throw new Error('Select or create a restaurant first.');
      if (name.trim().length < 2) throw new Error('Printer name is required.');
      const categoryFilterNames = categoryFilterText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      const payload = {
        name: name.trim(),
        role,
        connectionType,
        paperWidth,
        isEnabled: editingPrinter ? editingPrinter.isEnabled : true,
        isDefault,
        copies: Math.max(1, Math.min(5, Number(copies) || 1)),
        autoCut,
        openCashDrawer: role === 'owner' || role === 'both' ? openCashDrawer : false,
        showPricesOnKitchen,
        categoryFilterNames,
        usbVendorId,
        usbProductId,
        bluetoothDeviceName: bluetoothDeviceName.trim() || undefined,
        networkHost: networkHost.trim() || undefined,
        networkPort: Number(networkPort) || 9100,
        bridgeUrl: bridgeUrl.trim() || undefined,
        headerNote: headerNote.trim() || undefined,
        footerNote: footerNote.trim() || undefined,
      };

      if (editingPrinter) {
        await updatePrinter(editingPrinter.id, activeRestaurant.id, payload);
      } else {
        await createPrinter({ restaurantId: activeRestaurant.id, ...payload });
      }
    },
    onSuccess: () => {
      toast.success(editingPrinter ? 'Printer updated.' : 'Thermal printer added!');
      setModalOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save printer.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePrinter(id),
    onSuccess: () => {
      toast.success('Printer removed.');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not delete printer.'),
  });

  const handleTestPrint = async (printer: ThermalPrinter) => {
    if (!activeRestaurant) return;
    setPrintingId(printer.id);
    try {
      await printTicketToPrinter(printer, activeRestaurant, createSampleTicket());
      toast.success(`Test print sent to "${printer.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Print failed.');
    } finally {
      setPrintingId(null);
    }
  };

  const handleTestPrintAll = async () => {
    if (!activeRestaurant) return;
    const enabled = (printersQuery.data ?? []).filter((p) => p.isEnabled);
    if (enabled.length === 0) {
      toast.info('Enable at least one printer first.');
      return;
    }
    const ticket = createSampleTicket();
    let successCount = 0;
    for (const printer of enabled) {
      try {
        await printTicketToPrinter(printer, activeRestaurant, ticket);
        successCount++;
      } catch (err) {
        toast.error(`${printer.name}: ${err instanceof Error ? err.message : 'Failed'}`);
      }
    }
    if (successCount > 0) {
      toast.success(`Dispatched sample ticket to ${successCount} printer(s).`);
    }
  };

  const handlePairUsb = async () => {
    try {
      const info = await pairUsbPrinter();
      setUsbVendorId(info.vendorId);
      setUsbProductId(info.productId);
      toast.success(`Paired USB printer: ${info.productName || `VID:${info.vendorId}`}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'USB pairing cancelled.');
    }
  };

  const handlePairBluetooth = async () => {
    try {
      const info = await pairBluetoothPrinter();
      setBluetoothDeviceName(info.name);
      toast.success(`Paired Bluetooth printer: ${info.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bluetooth pairing cancelled.');
    }
  };

  if (!activeRestaurant) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="font-medium text-slate-800">Please create your restaurant profile first.</p>
          <Link to="/app/restaurant" className="mt-4 inline-block">
            <Button>Go to Restaurant Profile</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const printers = printersQuery.data ?? [];
  const comboCount = printers.filter((p) => p.role === 'both').length;
  const ownerCount = printers.filter((p) => p.role === 'owner' || p.role === 'both').length;
  const kitchenCount = printers.filter(
    (p) => p.role === 'kitchen' || p.role === 'bar' || p.role === 'both'
  ).length;
  const enabledCount = printers.filter((p) => p.isEnabled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Thermal Printers</h1>
          <p className="mt-1 text-sm text-slate-600">
            Use <strong>1 main printer for both Bill &amp; KOT</strong> (great for small cafés &amp;
            hotels) or connect <strong>multiple separate printers</strong> for billing, kitchen &amp; bar.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {enabledCount > 0 && (
            <Button variant="outline" onClick={() => void handleTestPrintAll()}>
              <Printer className="h-4 w-4" />
              Test Print All ({enabledCount})
            </Button>
          )}
          <Button onClick={() => openPresetModal('both')}>
            <Plus className="h-4 w-4" />
            Add Printer
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Receipt / Bill Printers</span>
              <Receipt className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900">{ownerCount}</p>
            {comboCount > 0 && (
              <p className="mt-0.5 text-[11px] text-slate-500">incl. {comboCount} combo (Bill + KOT)</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Kitchen / Bar KOT Printers</span>
              <ChefHat className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900">{kitchenCount}</p>
            {comboCount > 0 && (
              <p className="mt-0.5 text-[11px] text-slate-500">incl. {comboCount} combo (Bill + KOT)</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Active Printers</span>
              <Printer className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900">{enabledCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick-Add Presets */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => openPresetModal('both')}
          className="flex items-start gap-3.5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4 text-left transition-colors hover:border-emerald-500 hover:bg-emerald-50"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Printer className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-semibold text-slate-900">+ 1 Printer (Bill + KOT)</p>
              <Badge variant="success">Small Café</Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Prints Main Bill + Kitchen KOT together on one 80mm or 58mm roll.
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => openPresetModal('owner')}
          className="flex items-start gap-3.5 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-4 text-left transition-colors hover:border-brand-400 hover:bg-brand-50"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">+ Owner Receipt Only</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Separate 80mm counter bill printer with prices, GST &amp; total.
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => openPresetModal('kitchen')}
          className="flex items-start gap-3.5 rounded-xl border-2 border-dashed border-amber-200 bg-amber-50/40 p-4 text-left transition-colors hover:border-amber-400 hover:bg-amber-50"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">+ Kitchen KOT Only</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Separate 58mm kitchen ticket with quantities, notes &amp; routing.
            </p>
          </div>
        </button>
      </div>

      {/* Printer List */}
      {printersQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading printers...</p>
      ) : printers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Printer className="h-10 w-10 text-slate-300" />
            <p className="font-semibold text-slate-800">No thermal printers added yet</p>
            <p className="max-w-md text-xs text-slate-500">
              Add your Owner Counter receipt printer and Kitchen KOT printer above. You can preview
              tickets and run test prints via Browser Print, USB (WebUSB), Bluetooth, or a LAN bridge.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {printers.map((printer) => {
            const meta = ROLE_META[printer.role];
            return (
              <Card key={printer.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col gap-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
                        <RoleIcon role={printer.role} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate font-bold text-slate-900">{printer.name}</h2>
                          {printer.isDefault && <Badge variant="success">Default</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{meta.description}</p>
                      </div>
                    </div>
                    <Switch
                      label={`Enable ${printer.name}`}
                      checked={printer.isEnabled}
                      onCheckedChange={(next) => {
                        void updatePrinter(printer.id, activeRestaurant.id, {
                          isEnabled: next,
                        }).then(() => {
                          toast.success(next ? 'Printer enabled.' : 'Printer disabled.');
                          invalidate();
                        });
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                    <Badge variant="default">{printer.paperWidth}mm roll</Badge>
                    <Badge variant="default">
                      <ConnectionIcon type={printer.connectionType} className="h-3 w-3" />
                      {printer.connectionType === 'browser'
                        ? 'Browser Print'
                        : printer.connectionType === 'webusb'
                          ? 'WebUSB'
                          : printer.connectionType === 'webbluetooth'
                            ? 'Bluetooth'
                            : 'LAN Bridge'}
                    </Badge>
                    {printer.copies > 1 && <Badge variant="default">{printer.copies} copies</Badge>}
                  </div>

                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <p>
                      <strong>Category routing:</strong>{' '}
                      {printer.categoryFilterNames?.length
                        ? printer.categoryFilterNames.join(', ')
                        : 'All categories'}
                    </p>
                    {printer.connectionType === 'network' && printer.networkHost && (
                      <p className="mt-1 font-mono text-[11px]">
                        Target: {printer.networkHost}:{printer.networkPort ?? 9100}
                      </p>
                    )}
                    {printer.connectionType === 'webusb' && printer.usbVendorId !== undefined && (
                      <p className="mt-1 font-mono text-[11px]">
                        USB VID:{printer.usbVendorId} PID:{printer.usbProductId}
                      </p>
                    )}
                    {printer.connectionType === 'webbluetooth' && printer.bluetoothDeviceName && (
                      <p className="mt-1 text-[11px]">Device: {printer.bluetoothDeviceName}</p>
                    )}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <Button
                      size="sm"
                      loading={printingId === printer.id}
                      onClick={() => void handleTestPrint(printer)}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Test Print
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setPreviewPrinter(printer)}>
                      <Eye className="h-3.5 w-3.5" />
                      Preview Ticket
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openEditModal(printer)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget(printer)}
                      aria-label={`Delete ${printer.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Honest Browser Connection Info Note */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <div className="space-y-1">
          <p className="font-semibold">How thermal printing works in this web / PWA app:</p>
          <p>
            <strong>Browser Print</strong> works everywhere (USB, Wi-Fi, AirPrint, Android system
            printers). <strong>WebUSB</strong> ({hwSupport.webusb ? 'available' : 'Chrome/Edge only'})
            and <strong>Web Bluetooth</strong> (
            {hwSupport.webbluetooth ? 'available' : 'Chrome/Edge only'}) send raw ESC/POS bytes
            directly without a print dialog. For raw <strong>LAN IP (port 9100)</strong> printers,
            browsers require a lightweight local HTTP print bridge URL because web pages cannot open
            raw TCP sockets.
          </p>
        </div>
      </div>

      {/* Add / Edit Printer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPrinter ? `Edit "${editingPrinter.name}"` : 'Add Thermal Printer'}
        description="Assign this printer as an Owner Receipt printer or a Kitchen/Bar KOT printer."
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-name">Printer Name *</Label>
              <Input
                id="p-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Main Kitchen KOT or Billing Counter"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-role">Printer Role</Label>
              <Select
                id="p-role"
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as PrinterRole;
                  setRole(nextRole);
                  if (!editingPrinter) {
                    setPaperWidth(nextRole === 'owner' || nextRole === 'both' ? 80 : 58);
                  }
                }}
              >
                <option value="both">Bill + KOT (Same Printer — Small Café / Hotel)</option>
                <option value="owner">Owner / Cashier Receipt Only</option>
                <option value="kitchen">Kitchen KOT Printer Only</option>
                <option value="bar">Bar / Beverage KOT Printer</option>
                <option value="other">Other Station</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-width">Paper Roll Width</Label>
              <Select
                id="p-width"
                value={String(paperWidth)}
                onChange={(e) => setPaperWidth(Number(e.target.value) as ThermalPaperWidth)}
              >
                <option value="80">80mm (48 chars / line)</option>
                <option value="58">58mm (32 chars / line)</option>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-conn">Connection Method</Label>
              <Select
                id="p-conn"
                value={connectionType}
                onChange={(e) => setConnectionType(e.target.value as PrinterConnectionType)}
              >
                {(Object.keys(CONNECTION_LABELS) as PrinterConnectionType[]).map((k) => (
                  <option key={k} value={k}>
                    {CONNECTION_LABELS[k]}
                  </option>
                ))}
              </Select>
            </div>

            {connectionType === 'webusb' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                <div className="text-xs text-slate-600">
                  {usbVendorId !== undefined
                    ? `Paired USB VID:${usbVendorId} PID:${usbProductId}`
                    : 'Click to select your USB thermal printer.'}
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void handlePairUsb()}>
                  <Usb className="h-3.5 w-3.5" />
                  Pair USB Printer
                </Button>
              </div>
            )}

            {connectionType === 'webbluetooth' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                <div className="text-xs text-slate-600">
                  {bluetoothDeviceName
                    ? `Paired device: ${bluetoothDeviceName}`
                    : 'Click to select a Bluetooth thermal printer.'}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handlePairBluetooth()}
                >
                  <Bluetooth className="h-3.5 w-3.5" />
                  Pair Bluetooth
                </Button>
              </div>
            )}

            {connectionType === 'network' && (
              <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="p-host">Printer IP Address</Label>
                  <Input
                    id="p-host"
                    value={networkHost}
                    onChange={(e) => setNetworkHost(e.target.value)}
                    placeholder="192.168.1.100"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="p-port">Port</Label>
                  <Input
                    id="p-port"
                    type="number"
                    value={networkPort}
                    onChange={(e) => setNetworkPort(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor="p-bridge">Local HTTP Print Bridge URL</Label>
                  <Input
                    id="p-bridge"
                    value={bridgeUrl}
                    onChange={(e) => setBridgeUrl(e.target.value)}
                    placeholder="http://localhost:9191/print"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="p-copies">Copies per Ticket</Label>
              <Input
                id="p-copies"
                type="number"
                min={1}
                max={5}
                value={copies}
                onChange={(e) => setCopies(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-cats">Route Categories (optional)</Label>
              <Input
                id="p-cats"
                value={categoryFilterText}
                onChange={(e) => setCategoryFilterText(e.target.value)}
                placeholder="Blank = all, e.g. Main Course, Tandoor"
              />
            </div>

            {(role === 'owner' || role === 'both') && (
              <>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="p-header">Receipt Header Note (optional)</Label>
                  <Input
                    id="p-header"
                    value={headerNote}
                    onChange={(e) => setHeaderNote(e.target.value)}
                    placeholder="e.g. GSTIN: 29ABCDE1234F1Z5"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="p-footer">Receipt Footer Note</Label>
                  <Input
                    id="p-footer"
                    value={footerNote}
                    onChange={(e) => setFooterNote(e.target.value)}
                    placeholder="Thank you! Visit again."
                  />
                </div>
              </>
            )}

            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                <span className="text-sm text-slate-700">Set as default for this role</span>
                <Switch checked={isDefault} onCheckedChange={setIsDefault} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                <span className="text-sm text-slate-700">Auto-cut paper (ESC/POS)</span>
                <Switch checked={autoCut} onCheckedChange={setAutoCut} />
              </div>
              {(role === 'owner' || role === 'both') && (
                <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-sm text-slate-700">Kick open cash drawer after bill print</span>
                  <Switch checked={openCashDrawer} onCheckedChange={setOpenCashDrawer} />
                </div>
              )}
              {(role === 'kitchen' || role === 'bar' || role === 'both') && (
                <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-sm text-slate-700">Show prices on Kitchen / Bar KOT</span>
                  <Switch
                    checked={showPricesOnKitchen}
                    onCheckedChange={setShowPricesOnKitchen}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editingPrinter ? 'Save Changes' : 'Add Printer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Live Thermal Ticket Preview Modal */}
      <Modal
        open={Boolean(previewPrinter)}
        onClose={() => setPreviewPrinter(null)}
        title={previewPrinter ? `Ticket Preview — ${previewPrinter.name}` : 'Preview'}
        description={
          previewPrinter
            ? `${previewPrinter.paperWidth}mm roll (${getLineWidth(previewPrinter.paperWidth)} chars/line) · Sample order #TEST-101`
            : undefined
        }
      >
        {previewPrinter && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-4 rounded-xl bg-slate-100 p-4">
              {previewPrinter.role === 'both' ? (
                <>
                  <div className="w-full max-w-full space-y-1.5 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      1. Main Customer / Owner Bill
                    </p>
                    <pre
                      className="mx-auto overflow-x-auto rounded-lg border border-slate-300 bg-white p-4 text-left font-mono text-xs leading-snug text-slate-900 shadow-sm"
                      style={{ width: previewPrinter.paperWidth === 58 ? '280px' : '380px' }}
                    >
                      {buildTicketLines(
                        previewPrinter,
                        activeRestaurant,
                        createSampleTicket(),
                        false,
                        'owner'
                      ).join('\n')}
                    </pre>
                  </div>
                  <div className="flex w-full max-w-xs items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <span className="h-px flex-1 border-t border-dashed border-slate-400" />
                    Auto-Cut / Tear Here
                    <span className="h-px flex-1 border-t border-dashed border-slate-400" />
                  </div>
                  <div className="w-full max-w-full space-y-1.5 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      2. Kitchen Order Ticket (KOT)
                    </p>
                    <pre
                      className="mx-auto overflow-x-auto rounded-lg border border-slate-300 bg-white p-4 text-left font-mono text-xs leading-snug text-slate-900 shadow-sm"
                      style={{ width: previewPrinter.paperWidth === 58 ? '280px' : '380px' }}
                    >
                      {buildTicketLines(
                        previewPrinter,
                        activeRestaurant,
                        createSampleTicket(),
                        false,
                        'kitchen'
                      ).join('\n')}
                    </pre>
                  </div>
                </>
              ) : (
                <pre
                  className="overflow-x-auto rounded-lg border border-slate-300 bg-white p-4 font-mono text-xs leading-snug text-slate-900 shadow-sm"
                  style={{ width: previewPrinter.paperWidth === 58 ? '280px' : '380px' }}
                >
                  {buildTicketLines(
                    previewPrinter,
                    activeRestaurant,
                    createSampleTicket(),
                    false
                  ).join('\n')}
                </pre>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPreviewPrinter(null)}>
                Close
              </Button>
              <Button onClick={() => void handleTestPrint(previewPrinter)}>
                <Printer className="h-4 w-4" />
                Print This Sample
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Remove "${deleteTarget?.name}"?`}
        description="This removes the printer configuration from your restaurant dashboard."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
          >
            Remove Printer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
