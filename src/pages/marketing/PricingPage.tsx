import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Cpu,
  HelpCircle,
  Printer,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const includedFeatures = [
  {
    title: 'QR table ordering',
    detail: 'Optional dine-in & takeaway ordering with Pay at Counter / Counter UPI and live sound alerts.',
  },
  {
    title: 'Order management',
    detail: 'Pending approval queue, staff/counter order punching, status tracking & 1-click reprints.',
  },
  {
    title: 'Thermal printing (Bill + KOT)',
    detail: '58mm & 80mm ESC/POS & browser printing — including 1-printer Bill + KOT combo mode.',
  },
  {
    title: 'Multiple printer support',
    detail: 'Route tickets across separate Owner Receipt, Kitchen KOT, Bar & custom station printers.',
  },
  {
    title: 'Staff portal',
    detail: 'Role-based workspace for availability managers, menu editors & read-only analytics viewers.',
  },
  {
    title: 'Sales analytics',
    detail: 'Orders, revenue, average order value, paid/unpaid split, top dishes, QR scans & page views.',
  },
  {
    title: 'JSON import/export',
    detail: 'Bulk import menus via file/paste (+ AI photo prompt), export menus & download full backups.',
  },
  {
    title: 'All six themes',
    detail: 'Classic, Minimal, Premium, Café, Dark & Traditional with custom colors, fonts & layouts.',
  },
  {
    title: 'Permanent QR codes & print PDFs',
    detail: 'A5 stands, A4 table tents, 4-up sticker grids & PNG downloads that never need reprinting.',
  },
  {
    title: 'Multi-menu schedules & languages',
    detail: 'Breakfast/Lunch/Dinner schedules, Draft/Live/Paused controls & EN / KN / HI translations.',
  },
  {
    title: 'Installable PWA & backups',
    detail: 'Install like an app on Android, iPhone & desktop — export your data anytime for free.',
  },
  {
    title: 'Restaurant ID & Google Sign-In',
    detail: 'Unique Registration ID login, multi-business switcher & Google or Email authentication.',
  },
];

const noHiddenCharges = [
  {
    title: 'No monthly subscription',
    detail: 'Use every core feature without recurring bills or trial expiry timers.',
  },
  {
    title: 'No per-order commission',
    detail: 'Keep 100% of your sales revenue whether you get 5 orders a day or 500.',
  },
  {
    title: 'No payment gateway fees from Maja Menu',
    detail: 'Customers pay directly at your counter (Cash or Counter UPI) — zero platform cut.',
  },
  {
    title: 'No customer-facing advertisements',
    detail: 'Diners see only your restaurant branding and dishes — never third-party ads or pop-ups.',
  },
  {
    title: 'No forced upgrades',
    detail: 'Your published menus, QR codes, and core ordering tools stay free without paywalls.',
  },
];

const hardwareRequirements = [
  {
    icon: Printer,
    title: 'Thermal printers (optional)',
    detail:
      'Any 58mm or 80mm thermal printer (USB, Bluetooth, Wi-Fi/LAN via bridge, or system print). You can also run the menu without a printer.',
  },
  {
    icon: Sparkles,
    title: 'Paper rolls & consumables',
    detail:
      '58mm or 80mm thermal paper rolls, QR table stands, or laminated sticker prints are purchased separately from your local vendor.',
  },
  {
    icon: Wifi,
    title: 'Internet connectivity',
    detail:
      'A standard Wi-Fi or mobile data connection is needed for live menu updates, incoming QR orders, and real-time analytics.',
  },
  {
    icon: Smartphone,
    title: 'Compatible devices',
    detail:
      'Any modern smartphone, tablet, laptop, or desktop with Chrome, Edge, or Safari. (WebUSB/Web Bluetooth direct printing requires Chrome or Edge.)',
  },
];

const faqs = [
  {
    q: 'Is Maja Menu really ₹0 to use?',
    a: 'Yes. The entire core platform — QR menus, QR table ordering, order management, Bill + KOT thermal printing, multi-printer routing, staff portal, sales analytics, JSON import/export, and all six themes — is free with no monthly subscription, no commission, and no customer-facing ads.',
  },
  {
    q: 'Do I have to reprint QR codes when I change prices or dishes?',
    a: 'No. Every menu gets a permanent QR code URL (/qr/:publicCode). Update prices, mark dishes sold out, upload photos, or pause a menu anytime — the printed QR code automatically opens the latest live version.',
  },
  {
    q: 'Can I use just one thermal printer, or multiple printers?',
    a: 'Both work. Small cafés and hotels with a single 58mm or 80mm printer can choose the "Bill + KOT (1 Printer)" combo mode to print both the customer bill and kitchen ticket on the same roll. Larger venues can add separate Owner Receipt, Kitchen KOT, and Bar printers with category-based routing.',
  },
  {
    q: 'Who owns my restaurant and menu data?',
    a: 'You do. You can export individual menus as JSON or download a complete restaurant backup (profile, menus, categories, dishes, QR metadata, printers, and staff list) anytime from Dashboard → Settings → Export Backup (JSON).',
  },
  {
    q: 'What happens if an account is suspended or terminated?',
    a: 'Accounts that violate fair-use guidelines — such as automated scraping, spam, illegal content, or abuse of shared cloud resources — may be suspended to keep the platform reliable for other businesses. Keeping periodic JSON backups ensures you always have an offline copy of your menu data, and you can also self-host Maja Menu on your own Firebase project at any time under the MIT License.',
  },
];

const sustainabilityPillars = [
  {
    icon: ShieldCheck,
    title: 'MIT open-source license',
    detail:
      'Maja Menu is released under the permissive MIT License — free for commercial and personal use, inspection, modification, and community contributions.',
  },
  {
    icon: Server,
    title: 'Firebase free-tier hosting',
    detail:
      'Built lean to run on Firebase Spark (Auth, Cloud Firestore, and Hosting) with inline compressed WebP images and lightweight lazy-loaded customer menus.',
  },
  {
    icon: Check,
    title: 'Fair-use policies',
    detail:
      'Image uploads are capped at 5 MB (JPG, PNG, WebP, AVIF) and abusive/automated traffic is blocked so shared free hosting remains fast for every small business.',
  },
  {
    icon: Cpu,
    title: 'Optional self-hosting',
    detail:
      'Large chains or teams that want dedicated quotas, custom domains, or full infrastructure control can clone the repository from GitHub and deploy on their own Firebase project.',
  },
];

export function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center">
        <Badge variant="success" className="mb-3">
          Free Forever Core · MIT Open Source
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Everything you need to run a digital menu — for ₹0
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-600">
          Transparent, zero-commission software for restaurants, hotels, cafés, bakeries, juice
          shops, and food trucks. No hidden charges and no forced upgrades.
        </p>
      </div>

      {/* Prominent Manifesto Statement */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-700 px-6 py-10 text-center text-white shadow-xl sm:px-10 sm:py-12">
        <p className="font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          Good food deserves better technology.
          <br />
          <span className="text-amber-300">Not another monthly subscription.</span>
        </p>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-brand-100 sm:text-base">
          Maja Menu gives independent food businesses access to digital restaurant technology
          without expensive software subscriptions.
        </p>
        <p className="mt-5 font-display text-sm font-bold uppercase tracking-[0.2em] text-white sm:text-base">
          Free. Open source. Forever.
        </p>
      </section>

      {/* 1. Everything Included for ₹0 (Highest Priority) */}
      <section aria-labelledby="included-heading" className="space-y-6">
        <Card className="border-2 border-brand-600 shadow-lg shadow-brand-600/5">
          <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                Complete Platform — All Features Unlocked
              </span>
              <h2
                id="included-heading"
                className="mt-3 font-display text-4xl font-extrabold text-slate-900"
              >
                ₹0 <span className="text-lg font-medium text-slate-500">/ forever</span>
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Every restaurant gets the full toolkit from day one — no locked tiers.
              </p>
            </div>
            <Link to="/signup" className="shrink-0">
              <Button size="lg" className="w-full sm:w-auto">
                Start Free Now
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {includedFeatures.map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{feature.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {feature.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 2. No Hidden Charges */}
      <section aria-labelledby="no-hidden-heading" className="space-y-5">
        <div className="text-center">
          <h2 id="no-hidden-heading" className="text-2xl font-bold text-slate-900">
            No hidden charges
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Simple, honest terms — what you see is exactly what you pay (₹0 from Maja Menu).
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {noHiddenCharges.map((item) => (
            <Card key={item.title} className="border-emerald-100 bg-emerald-50/40">
              <CardContent className="flex items-start gap-3 pt-5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 3. Hardware Requirements */}
      <section aria-labelledby="hardware-heading" className="space-y-5">
        <div className="text-center">
          <h2 id="hardware-heading" className="text-2xl font-bold text-slate-900">
            Hardware &amp; connectivity requirements
          </h2>
          <p className="mx-auto mt-1 max-w-2xl text-sm text-slate-600">
            Maja Menu software is free. However, physical hardware, supplies, and internet service
            are separate costs purchased directly from your own providers.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {hardwareRequirements.map((req) => {
            const Icon = req.icon;
            return (
              <Card key={req.title}>
                <CardContent className="flex items-start gap-3.5 pt-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{req.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{req.detail}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Frequently Asked Questions */}
      <section aria-labelledby="faq-heading" className="space-y-5">
        <div className="text-center">
          <h2
            id="faq-heading"
            className="flex items-center justify-center gap-2 text-2xl font-bold text-slate-900"
          >
            <HelpCircle className="h-6 w-6 text-brand-600" />
            Frequently asked questions
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Answers on free usage, QR codes, printers, data ownership, and accounts.
          </p>
        </div>
        <div className="mx-auto max-w-3xl divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-brand-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. How Maja Menu Stays Free */}
      <section aria-labelledby="how-free-heading" className="space-y-5">
        <div className="text-center">
          <h2 id="how-free-heading" className="text-2xl font-bold text-slate-900">
            How Maja Menu stays free
          </h2>
          <p className="mx-auto mt-1 max-w-2xl text-sm text-slate-600">
            Open-source software and lean serverless architecture keep ongoing hosting costs near
            zero — with clear fair-use guardrails for everyone.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sustainabilityPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title}>
                <CardHeader className="pb-2">
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-sm">{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-slate-600">
                  {pillar.detail}
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            Ready to launch your digital menu in minutes — with zero monthly fees?
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link to="/signup">
              <Button size="lg">Create Free Menu</Button>
            </Link>
            <a
              href="https://github.com/karthiksg-web/majamenu"
              target="_blank"
              rel="noreferrer"
            >
              <Button size="lg" variant="outline">
                View Source / Self-Host
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
