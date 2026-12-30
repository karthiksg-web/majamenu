import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Download,
  Layers,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { LiveOpsPanel } from '@/components/orders/LiveOpsPanel';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';

const highlights = [
  {
    icon: QrCode,
    title: 'Permanent QR Codes',
    description: 'Print table stickers once. Update prices, dishes, or availability anytime without reprinting.',
  },
  {
    icon: Layers,
    title: 'Multiple Menus per Business',
    description: 'Run Breakfast, Lunch, Dinner, Beverages, or Weekend Specials independently from one dashboard.',
  },
  {
    icon: Clock,
    title: 'Smart Serving Schedules',
    description: 'Set timezone-aware hours for each menu. Manual pause always overrides schedules instantly.',
  },
  {
    icon: Smartphone,
    title: 'Zero App Needed for Diners',
    description: 'Customers scan with their phone camera and browse a fast, clean, ad-free menu immediately.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Business Isolation',
    description: 'Every restaurant’s menus, images, and drafts are protected by Firebase Security Rules.',
  },
  {
    icon: Sparkles,
    title: 'Installable Owner PWA',
    description: 'Install Maja Menu right from your browser on Android, iPhone, or desktop — built for busy kitchens.',
  },
];

const faqs = [
  {
    q: 'Is Maja Menu really free?',
    a: 'Yes. The core digital menu platform — multiple menus, categories, dishes, permanent QR codes, and public hosting — is free and open-source under the MIT License, with fair-use storage limits.',
  },
  {
    q: 'Do my customers need to install an app?',
    a: 'Never. Customers simply scan the QR code with their normal phone camera and view your live menu in their mobile browser.',
  },
  {
    q: 'What happens when I edit a dish price?',
    a: 'The change updates immediately. Customers refreshing the same QR code URL see the new price with zero reprinting.',
  },
  {
    q: 'Can I hide a menu temporarily without deleting it?',
    a: 'Yes. Each menu has separate Publish and Active controls. Deactivating hides it from diners with a polite unavailable message while preserving all dishes and the QR code.',
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Free &amp; Open Source · Zero Ads on Customer Menus
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Your menu.{' '}
              <span className="text-brand-600">One scan</span>{' '}
              <span className="text-crimson-600">away.</span>
            </h1>
            <p className="max-w-xl text-lg text-slate-600">
              Create and manage digital menus once for your restaurant, café, bakery, hotel, juice
              shop, or food truck. Customers scan a permanent QR code to see your latest live menu
              — no reprinting, no customer app required.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/signup">
                <Button size="lg">
                  Create Your Free Menu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </Link>
              <InstallAppButton size="lg" variant="secondary" />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Permanent QR URLs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Multi-menu scheduling
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Installable Owner &amp; Staff PWA
              </span>
            </div>
          </div>

          {/* Mobile Menu Visual Mock */}
          <div className="flex justify-center">
            <div className="w-full max-w-xs overflow-hidden rounded-[2.25rem] border-[8px] border-slate-900 bg-white shadow-2xl">
              <div className="bg-brand-600 px-5 py-6 text-white">
                <div className="flex items-center gap-3">
                  <img
                    src="/images/logo-circle.png"
                    alt="Sample restaurant menu icon"
                    className="h-11 w-11 rounded-full bg-white p-0.5"
                  />
                  <div>
                    <p className="font-display text-base font-bold">Sisyaa Café</p>
                    <p className="text-xs text-brand-100">All-Day Breakfast · Live</p>
                  </div>
                </div>
              </div>
              <div className="space-y-3 bg-slate-50 p-4">
                <div className="flex gap-2 overflow-hidden">
                  <span className="rounded-full bg-brand-600 px-3 py-1 text-[11px] font-medium text-white">
                    South Indian
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
                    Beverages
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
                    Desserts
                  </span>
                </div>
                {[
                  { name: 'Masala Dosa', desc: 'Crispy crepe with spiced potato filling & chutney', price: '₹120', tag: 'Bestseller' },
                  { name: 'Filter Coffee', desc: 'Traditional South Indian brass tumbler brew', price: '₹45', tag: 'Veg' },
                  { name: 'Idli Sambar Plate', desc: 'Steamed rice cakes served hot with lentil stew', price: '₹80', tag: 'Vegan' },
                ].map((dish) => (
                  <div key={dish.name} className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{dish.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{dish.desc}</p>
                      </div>
                      <span className="text-sm font-bold text-brand-700">{dish.price}</span>
                    </div>
                    <span className="mt-2 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                      {dish.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works 3 steps */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Live in three simple steps
          </h2>
          <p className="mt-2 text-slate-600">
            Designed so any local restaurant owner can launch a digital menu in minutes.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { step: '01', title: 'Create your menu', body: 'Register your business, receive a unique Registration ID, and organize menus, categories, and dishes with INR pricing and photos.' },
            { step: '02', title: 'Publish & generate QR', body: 'Publish when ready, toggle active status anytime, and download a permanent high-resolution PNG or print-ready PDF QR code.' },
            { step: '03', title: 'Display at your tables', body: 'Customers scan with their phone camera. Edit prices or pause sold-out dishes anytime — the printed QR keeps working forever.' },
          ].map((item) => (
            <Card key={item.step}>
              <CardContent className="space-y-2 pt-6">
                <span className="font-display text-3xl font-extrabold text-brand-200">{item.step}</span>
                <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600">{item.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Live Operations & Kitchen KOT Showcase */}
      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Sample Preview · Real-Time Dashboard
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            Live tables, Kitchen KOT &amp; sales at a glance
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Every QR table order rings instantly on your dashboard, updates today&apos;s sales,
            and prints straight to your 58mm or 80mm thermal printer (Bill + KOT).
          </p>
        </div>
        <LiveOpsPanel
          activeTablesValue="8 Active"
          inKitchenValue="4 Tickets"
          pendingValue="2 Orders"
          todaySalesValue="₹14,680"
          orderCard={{
            title: 'Table T-04 · QR Order',
            statusLabel: 'Preparing',
            statusTone: 'amber',
            items: [
              { label: '2× Paneer Tikka Masala', amount: '₹640' },
              { label: '3× Butter Garlic Naan', amount: '₹270' },
            ],
            footerLeft: 'GST (5%)',
            footerRight: '₹45.50',
          }}
          kotCard={{
            title: 'Kitchen Display (ORD-108)',
            badgeText: 'Ready to Serve',
            badgeTone: 'green',
            items: [
              '1× Filter Coffee (Strong)',
              '2× Masala Dosa (Extra Crisp)',
            ],
            printedText: 'Thermal KOT Printed · Table T-09',
          }}
        />
      </section>

      {/* Reports & GST Summary Showcase */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
              Reports
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Know your numbers, every day
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              See how your restaurant is doing while service is still on — not at the end of the
              month.
            </p>
            <ul className="space-y-2.5 pt-1 text-sm text-slate-700">
              {[
                'Live sales and revenue dashboard',
                'Full order history',
                'GST tax breakdown and financial reports',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-inner sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
                <div>
                  <p className="font-display text-base font-bold text-slate-900">
                    Sales &amp; GST Summary
                  </p>
                  <p className="text-[11px] text-slate-500">Sample preview</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
                  <Download className="h-3.5 w-3.5 text-brand-600" />
                  Export CSV
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Gross Sales</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-slate-900">
                    ₹1,42,800
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Orders</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-brand-700">318</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="text-[11px] font-medium text-emerald-800">GST Collected</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-emerald-700">
                    ₹7,140
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Everything a modern food business needs
            </h2>
            <p className="mt-2 text-slate-600">
              Clean, reliable MVP features with modular room for staff access, translations, and multi-branch growth.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          Frequently asked questions
        </h2>
        <div className="mt-8 space-y-4">
          {faqs.map((item) => (
            <Card key={item.q}>
              <CardContent className="pt-5">
                <h3 className="font-semibold text-slate-900">{item.q}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-brand-600 px-4 py-16 text-center text-white">
        <div className="mx-auto max-w-2xl space-y-4">
          <h2 className="text-3xl font-bold">Ready to digitize your menu?</h2>
          <p className="text-brand-100">
            Launch your first permanent QR menu for free in under 5 minutes.
          </p>
          <div className="pt-2">
            <Link to="/signup">
              <Button variant="accent" size="lg">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
