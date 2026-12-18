import { useState } from 'react';
import { ShieldCheck, User, Lock, Info, Palette } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axiosInstance';
import useAuth from '../hooks/useAuth';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

const Settings = () => {
  const { user } = useAuth();
  const isDemoUser = user?.email === 'demo@interviewforge.ai';

  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.currentPassword || !form.newPassword) {
      setError('Both current and new passwords are required');
      return;
    }
    if (form.newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }

    setIsSaving(true);
    try {
      await api.patch('/auth/update-password', form);
      setForm({ currentPassword: '', newPassword: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl page-enter">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          Settings
        </h1>
        <p className="text-sm text-text-muted mt-0.5">
          Customize your workspace appearance, profile details, and security
        </p>
      </div>

      {/* Appearance */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border">
          <Palette size={16} className="text-accent" />
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Appearance</h2>
            <p className="text-xs text-text-muted">
              Choose Light, Dark, or follow your System preference
            </p>
          </div>
        </div>

        <ThemeToggle variant="cards" />
      </Card>

      {/* Profile Overview */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border">
          <User size={16} className="text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Profile</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-text-muted">Full Name</p>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm font-semibold text-text-primary">{user?.name}</p>
              {isDemoUser && <Badge variant="success">Demo Account</Badge>}
            </div>
          </div>

          <div>
            <p className="text-xs text-text-muted">Email Address</p>
            <p className="text-sm font-medium text-text-primary mt-1">{user?.email}</p>
          </div>
        </div>
      </Card>

      {/* Password Update */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border">
          <Lock size={16} className="text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Security & Password</h2>
        </div>

        {isDemoUser ? (
          <div className="p-4 rounded-xl bg-base border border-border flex items-start gap-3 text-xs text-text-muted">
            <Info size={16} className="text-accent flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-text-primary">Viewer Mode Active</p>
              <p className="mt-0.5 leading-relaxed">
                Password updates are disabled for the shared Demo User account. Create your own free account to manage custom credentials.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md">
            {error && (
              <div className="p-3 rounded-xl border tone-danger text-xs">
                {error}
              </div>
            )}

            <Input
              label="Current Password"
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
              placeholder="Enter current password"
            />

            <Input
              label="New Password"
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="At least 8 characters"
              hint="Use uppercase, lowercase, and at least one number"
            />

            <Button type="submit" isLoading={isSaving} loadingText="Updating..." leftIcon={<ShieldCheck size={15} />}>
              Update Password
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};

export default Settings;
