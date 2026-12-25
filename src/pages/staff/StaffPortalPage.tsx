import { Link } from 'react-router-dom';
import { BarChart3, Clock, Edit3, ShieldCheck, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';

const plannedRoles = [
  {
    icon: Edit3,
    title: 'Menu Editor',
    badge: 'Phase 2',
    description: 'Create, edit, and reorder categories and dishes inside assigned menus.',
  },
  {
    icon: Clock,
    title: 'Availability Manager',
    badge: 'Phase 2',
    description: 'Quickly toggle sold-out dishes and pause/resume menus during busy service hours.',
  },
  {
    icon: BarChart3,
    title: 'Analytics Viewer',
    badge: 'Phase 2',
    description: 'Read-only access to menu page views and QR visit trends.',
  },
];

export function StaffPortalPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <Badge variant="info">Staff Sub-Platform</Badge>
          </div>
          <div className="flex items-center gap-2">
            <InstallAppButton />
            <Link to="/app">
              <Button variant="outline" size="sm">
                Owner Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-12">
        <Card className="border-brand-200 bg-brand-50/40">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-600" />
              <CardTitle className="text-xl">Staff Workspace (Ready for Phase 2)</CardTitle>
            </div>
            <CardDescription>
              The Firestore schema (<code>restaurant_members</code>) and Security Rules already
              support role-based staff access. Owners can pre-register staff invitations from{' '}
              <strong>Dashboard → Settings</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link to="/app/settings">
              <Button>Pre-Invite Staff from Settings</Button>
            </Link>
            <Link to="/login">
              <Button variant="outline">Sign In</Button>
            </Link>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {plannedRoles.map((role) => {
            const Icon = role.icon;
            return (
              <Card key={role.title}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="default">{role.badge}</Badge>
                  </div>
                  <h2 className="font-semibold text-slate-900">{role.title}</h2>
                  <p className="text-xs leading-relaxed text-slate-600">{role.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          Staff roles are enforced server-side via Firestore Security Rules — staff can never delete
          the restaurant, change owner settings, or self-promote permissions.
        </div>
      </main>
    </div>
  );
}
