import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

const steps = [
  { num: '1', title: 'Register & get your unique Registration ID', body: 'Sign up with your name, email, and password. MenuMedia issues a permanent Registration Number (e.g. MM-2026-AB12CD) that you can also use to sign in anytime.' },
  { num: '2', title: 'Create your restaurant profile', body: 'Add your business name, public link slug, business type, contact/WhatsApp number, location, logo, and cover image.' },
  { num: '3', title: 'Build one or more menus', body: 'Create Breakfast, Lunch, Dinner, Drinks, or Seasonal menus. Add categories, drag to reorder, upload dish photos, and set INR prices.' },
  { num: '4', title: 'Publish & activate independently', body: 'Draft menus stay hidden. Publish when approved, then toggle Active on or off independently or apply timezone-aware serving hours.' },
  { num: '5', title: 'Generate your permanent QR code', body: 'Download crisp PNG or print-ready PDF QR stands. Every code points to a permanent `/qr/:code` link that fetches live menu data.' },
  { num: '6', title: 'Update anytime — zero reprinting', body: 'Change a dish price or mark an item unavailable. Diners refreshing the same QR code immediately see your latest updates.' },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">How MenuMedia Works</h1>
      <p className="mt-3 text-slate-600">
        From signup to live table QR codes in six clear steps.
      </p>
      <div className="mt-10 space-y-4">
        {steps.map((s) => (
          <Card key={s.num}>
            <CardContent className="flex gap-4 pt-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">
                {s.num}
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">{s.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{s.body}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-8 flex justify-center">
        <Link to="/signup">
          <Button size="lg">Create Your Restaurant Account</Button>
        </Link>
      </div>
    </div>
  );
}
