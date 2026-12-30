import { useState } from 'react';
import { toast } from 'sonner';
import { Copy, Download, Heart, Mail, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { updateUserDisplayName } from '@/services/authService';
import {
  fetchRestaurantStaff,
  inviteStaffMember,
  revokeStaffMember,
  updateStaffMemberRole,
} from '@/services/restaurantService';
import {
  fetchMenuCategories,
  fetchMenuItems,
  fetchRestaurantMenus,
} from '@/services/menuService';
import { fetchMenuQrCodes } from '@/services/qrService';
import { fetchRestaurantPrinters } from '@/services/printerService';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { StaffPermissionRole } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';

export function SettingsPage() {
  const { user, profile, activeRestaurant, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);

  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffPermissionRole>('availability_manager');
  const [inviting, setInviting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportBackup = async () => {
    if (!activeRestaurant) return;
    setExporting(true);
    try {
      const [menus, printers, staff] = await Promise.all([
        fetchRestaurantMenus(activeRestaurant.id),
        fetchRestaurantPrinters(activeRestaurant.id),
        fetchRestaurantStaff(activeRestaurant.id),
      ]);
      const menuBundles = await Promise.all(
        menus.map(async (menu) => {
          const [categories, items, qrCodes] = await Promise.all([
            fetchMenuCategories(menu.id, activeRestaurant.id),
            fetchMenuItems(menu.id, activeRestaurant.id),
            fetchMenuQrCodes(menu.id, activeRestaurant.id),
          ]);
          return { menu, categories, items, qrCodes };
        })
      );
      const backup = {
        exportedAt: new Date().toISOString(),
        app: 'Maja Menu',
        restaurant: activeRestaurant,
        menus: menuBundles,
        printers,
        staff,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maja-menu-backup-${activeRestaurant.slug}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup JSON downloaded!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Backup export failed.');
    } finally {
      setExporting(false);
    }
  };

  const staffQuery = useQuery({
    queryKey: ['staff', activeRestaurant?.id],
    queryFn: () => fetchRestaurantStaff(activeRestaurant!.id),
    enabled: Boolean(activeRestaurant?.id),
  });

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !displayName.trim()) return;
    setSavingName(true);
    try {
      await updateUserDisplayName(user.uid, displayName);
      await refreshProfile();
      toast.success('Profile name updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingName(false);
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRestaurant || !staffEmail.includes('@') || !staffName.trim()) return;
    setInviting(true);
    try {
      await inviteStaffMember(activeRestaurant.id, {
        email: staffEmail,
        displayName: staffName,
        role: staffRole,
        restaurantName: activeRestaurant.name,
      });
      toast.success('Staff invite created! They can sign in on /staff with that email to accept.');
      setStaffEmail('');
      setStaffName('');
      void queryClient.invalidateQueries({ queryKey: ['staff', activeRestaurant.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invite failed.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your owner account, unique Registration Number, and staff invitations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Owner Identity</CardTitle>
          <CardDescription>
            Your Registration Number can be used instead of your email when signing in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-brand-700">Unique Registration Number</p>
              <p className="font-mono text-lg font-bold text-brand-900">
                {profile?.registrationNumber ?? '—'}
              </p>
            </div>
            {profile?.registrationNumber && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(profile.registrationNumber);
                  toast.success('Copied!');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
            )}
          </div>

          <form onSubmit={(e) => void handleSaveName(e)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Display Name</Label>
              <Input
                id="s-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-email">Email</Label>
              <Input id="s-email" value={profile?.email ?? user?.email ?? ''} disabled />
            </div>
            <div>
              <Button type="submit" loading={savingName}>
                Save Name
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {activeRestaurant && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-brand-600" />
              Staff Members (`/staff` Sub-Platform)
            </CardTitle>
            <CardDescription>
              Invite staff by email. When they sign in at <code>/staff</code> with Google or Email,
              they accept their assigned role automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={(e) => void handleInviteStaff(e)} className="grid gap-3 sm:grid-cols-4">
              <Input
                placeholder="Staff name"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
              />
              <Input
                type="email"
                placeholder="staff@email.com"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
              />
              <Select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as StaffPermissionRole)}
              >
                <option value="availability_manager">Availability Manager</option>
                <option value="menu_editor">Menu Editor</option>
                <option value="analytics_viewer">Analytics Viewer</option>
              </Select>
              <Button type="submit" loading={inviting}>
                Add Staff
              </Button>
            </form>

            {(staffQuery.data?.filter((m) => m.status !== 'claimed').length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">No staff invited yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {staffQuery.data
                  ?.filter((m) => m.status !== 'claimed')
                  .map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{member.displayName}</p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          className="h-8 w-auto text-xs"
                          aria-label={`Role for ${member.displayName}`}
                          value={member.role}
                          onChange={(e) => {
                            const nextRole = e.target.value as StaffPermissionRole;
                            void updateStaffMemberRole(member.id, nextRole).then(() => {
                              toast.success(`Updated role to ${nextRole.replace('_', ' ')}.`);
                              void queryClient.invalidateQueries({
                                queryKey: ['staff', activeRestaurant.id],
                              });
                            });
                          }}
                        >
                          <option value="availability_manager">Availability Manager</option>
                          <option value="menu_editor">Menu Editor</option>
                          <option value="analytics_viewer">Analytics Viewer</option>
                        </Select>
                        <Badge variant={member.status === 'active' ? 'success' : 'warning'}>
                          {member.status}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-red-600 hover:bg-red-50"
                          aria-label={`Remove ${member.displayName}`}
                          onClick={() => {
                            void revokeStaffMember(member.id).then(() => {
                              toast.success('Staff member removed.');
                              void queryClient.invalidateQueries({
                                queryKey: ['staff', activeRestaurant.id],
                              });
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeRestaurant && (
        <Card>
          <CardHeader>
            <CardTitle>Data Backup (Free JSON Export)</CardTitle>
            <CardDescription>
              Download a full offline copy of your restaurant profile, menus, categories, dishes,
              QR metadata, thermal printers, and staff list anytime.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              loading={exporting}
              onClick={() => void handleExportBackup()}
            >
              <Download className="h-4 w-4" />
              Export Backup (JSON)
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-brand-100 bg-brand-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Heart className="h-4 w-4 text-rose-500" />
            About Maja Menu
          </CardTitle>
          <CardDescription>
            This software is built by <strong className="text-slate-800">Karthik Sulakhe</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <p>
            Want to contribute, report a bug, or send some love? Reach out anytime.
          </p>
          <a
            href="mailto:projects.karthiksulakhe@gmail.com"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
          >
            <Mail className="h-3.5 w-3.5" />
            projects.karthiksulakhe@gmail.com
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
