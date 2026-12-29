import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import {
  AI_MENU_EXTRACTION_PROMPT,
  SAMPLE_MENU_IMPORT_JSON,
  parseMenuImportJson,
  type ParsedMenuImport,
} from '@/lib/menuImport';
import { formatCurrency } from '@/lib/utils';

interface MenuJsonImportModalProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  targetMode: 'create_menu' | 'existing_menu';
  existingMenuName?: string;
  importing?: boolean;
  onConfirmImport: (payload: {
    data: ParsedMenuImport;
    mode: 'merge' | 'replace';
    menuNameOverride?: string;
  }) => Promise<void>;
}

export function MenuJsonImportModal({
  open,
  onClose,
  currency,
  targetMode,
  existingMenuName,
  importing = false,
  onConfirmImport,
}: MenuJsonImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [menuNameOverride, setMenuNameOverride] = useState('');

  const parseResult = useMemo(() => {
    if (!rawJson.trim()) return null;
    return parseMenuImportJson(rawJson);
  }, [rawJson]);

  const handleClose = () => {
    if (importing) return;
    onClose();
  };

  const resetForm = () => {
    setRawJson('');
    setFileName(null);
    setImportMode('merge');
    setMenuNameOverride('');
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
      setFileName(file.name);
      const check = parseMenuImportJson(text);
      if (check.ok) {
        if (targetMode === 'create_menu' && check.data.name && !menuNameOverride.trim()) {
          setMenuNameOverride(check.data.name);
        }
        toast.success(
          `Loaded ${check.data.totalCategories} category(ies) & ${check.data.totalItems} dish(es).`
        );
      } else {
        toast.error('JSON has validation issues — check the error list below.');
      }
    } catch {
      toast.error('Could not read the selected file.');
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_MENU_IMPORT_JSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'majamenu-sample-menu.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Sample JSON downloaded!');
  };

  const handleCopyAiPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_MENU_EXTRACTION_PROMPT);
      toast.success('AI prompt copied! Paste it with a photo of your menu in ChatGPT or Gemini.');
    } catch {
      toast.error('Could not copy automatically. Please allow clipboard access.');
    }
  };

  const handleSubmit = async () => {
    if (!parseResult || !parseResult.ok) return;
    await onConfirmImport({
      data: parseResult.data,
      mode: targetMode === 'existing_menu' ? importMode : 'merge',
      menuNameOverride: targetMode === 'create_menu' ? menuNameOverride.trim() || undefined : undefined,
    });
    resetForm();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        targetMode === 'create_menu'
          ? 'Import Menu from JSON'
          : `Import JSON into ${existingMenuName ?? 'Menu'}`
      }
      description="Bulk-add categories and dishes in seconds. Upload photos manually anytime afterward."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Time-Saving Helper Bar */}
        <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            <p className="text-xs leading-relaxed text-brand-900">
              <strong>Fastest shortcut:</strong> Copy our AI prompt, send it with a photo of your
              printed menu to ChatGPT/Gemini, then upload or paste the JSON reply below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void handleCopyAiPrompt()}>
              <Copy className="h-3.5 w-3.5" />
              Copy AI Prompt
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleDownloadSample}>
              <Download className="h-3.5 w-3.5" />
              Download Sample JSON
            </Button>
          </div>
        </div>

        {/* File Upload */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileJson className="h-5 w-5 shrink-0 text-brand-600" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">
                {fileName || 'Upload a .json menu file'}
              </p>
              <p className="text-[11px] text-slate-500">
                Only dish name &amp; price are required. Images are optional and can be added manually.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                void handleFileChange(file);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Choose File
            </Button>
          </div>
        </div>

        {/* Paste JSON */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="menu-json-input">Or paste JSON directly</Label>
            {rawJson.trim() && (
              <button
                type="button"
                onClick={() => {
                  setRawJson('');
                  setFileName(null);
                }}
                className="text-xs font-medium text-slate-500 hover:text-red-600"
              >
                Clear
              </button>
            )}
          </div>
          <Textarea
            id="menu-json-input"
            className="min-h-[150px] font-mono text-xs"
            placeholder={'{\n  "name": "Dinner Menu",\n  "categories": [\n    { "name": "Starters", "items": [{ "name": "Paneer Tikka", "price": 240, "foodType": "veg" }] }\n  ]\n}'}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              if (fileName) setFileName(null);
            }}
          />
        </div>

        {/* Optional Menu Name Override when creating a brand new menu */}
        {targetMode === 'create_menu' && parseResult?.ok && (
          <div className="space-y-1">
            <Label htmlFor="import-menu-name">Menu Name</Label>
            <Input
              id="import-menu-name"
              placeholder={parseResult.data.name || 'Imported Menu'}
              value={menuNameOverride}
              onChange={(e) => setMenuNameOverride(e.target.value)}
            />
            <p className="text-[11px] text-slate-500">
              Created as a <strong>Draft</strong> so you can review and add photos before publishing.
            </p>
          </div>
        )}

        {/* Merge / Replace selector when importing into an existing menu */}
        {targetMode === 'existing_menu' && parseResult?.ok && (
          <div className="space-y-2">
            <Label>Import Mode</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`rounded-xl border-2 px-3 py-2.5 text-left text-xs transition-colors ${
                  importMode === 'merge'
                    ? 'border-brand-600 bg-brand-50 text-brand-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <p className="font-semibold">Merge (Recommended)</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Reuses matching category names and appends new dishes.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`rounded-xl border-2 px-3 py-2.5 text-left text-xs transition-colors ${
                  importMode === 'replace'
                    ? 'border-red-500 bg-red-50 text-red-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <p className="font-semibold">Replace All Contents</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Deletes existing categories &amp; dishes in this menu first.
                </p>
              </button>
            </div>
            {importMode === 'replace' && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                <span>
                  This permanently replaces all current categories, dishes, and uploaded dish photos
                  inside <strong>{existingMenuName}</strong>.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Validation Errors */}
        {parseResult && !parseResult.ok && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-1">
            <p className="flex items-center gap-1.5 font-semibold text-red-900">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              Please fix these JSON errors before importing:
            </p>
            <ul className="list-disc space-y-0.5 pl-5 font-mono text-[11px]">
              {parseResult.errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Live Preview */}
        {parseResult?.ok && (
          <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Ready to import
              </p>
              <div className="flex items-center gap-1.5">
                <Badge variant="success">{parseResult.data.totalCategories} categories</Badge>
                <Badge variant="brand">{parseResult.data.totalItems} dishes</Badge>
              </div>
            </div>

            {parseResult.data.warnings.length > 0 && (
              <div className="space-y-0.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                {parseResult.data.warnings.map((w, idx) => (
                  <p key={idx}>• {w}</p>
                ))}
              </div>
            )}

            <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-emerald-100 bg-white p-2.5">
              {parseResult.data.categories.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>{cat.name}</span>
                    <span className="text-slate-400">{cat.items.length} item(s)</span>
                  </div>
                  <div className="divide-y divide-slate-50 pl-2">
                    {cat.items.slice(0, 6).map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between gap-2 py-0.5 text-[11px] text-slate-600"
                      >
                        <span className="truncate">
                          {item.name}
                          {item.variants.length > 0 && (
                            <span className="ml-1 text-slate-400">
                              ({item.variants.length} sizes)
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-medium text-slate-800">
                          {formatCurrency(item.price, currency)}
                        </span>
                      </div>
                    ))}
                    {cat.items.length > 6 && (
                      <p className="py-0.5 text-[10px] italic text-slate-400">
                        + {cat.items.length - 6} more dish(es)
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <Button type="button" variant="outline" onClick={handleClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!parseResult?.ok}
            loading={importing}
            onClick={() => void handleSubmit()}
          >
            <Upload className="h-4 w-4" />
            {targetMode === 'create_menu'
              ? 'Create Menu & Import'
              : importMode === 'replace'
                ? 'Replace Menu Contents'
                : 'Import into Menu'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
