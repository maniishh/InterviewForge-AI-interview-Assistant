import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  X,
  UserCheck,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ThemeToggle from '../components/ui/ThemeToggle';

const RULES = [
  { id: 'len', label: '8+ characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'Uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'num', label: 'One number', test: (p) => /\d/.test(p) },
];

const getStrength = (pass) => {
  const passed = RULES.filter((r) => r.test(pass)).length;
  if (passed <= 1) return { level: 0, label: 'Weak', color: 'var(--danger)' };
  if (passed <= 2) return { level: 1, label: 'Fair', color: 'var(--warning)' };
  if (passed <= 3) return { level: 2, label: 'Good', color: 'var(--accent)' };
  return { level: 3, label: 'Strong', color: 'var(--success)' };
};

const Register = () => {
  const { register, loginDemo } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const strength = getStrength(form.password);

  const validate = () => {
    const e = {};
    if (!form.name || form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setIsLoading(true);
    try {
      await register(form.name, form.email, form.password, form.confirmPassword);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setServerError('');
    setDemoLoading(true);
    try {
      await loginDemo();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setDemoLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }));
  };

  return (
    <div className="min-h-screen w-full flex bg-base relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle variant="segmented" compact />
      </div>

      {/* Left Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between w-[46%] bg-surface border-r border-border p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-70"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, var(--accent-glow), transparent 45%), radial-gradient(circle at 80% 80%, var(--success-subtle), transparent 40%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-sm shadow-accent">
            IF
          </div>
          <span className="text-lg font-bold tracking-tight text-text-primary">
            Interview<span className="text-accent">Forge</span>
          </span>
        </div>

        <div className="relative z-10 my-auto py-8 max-w-md">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border tone-accent text-xs font-semibold mb-5">
            <Sparkles size={12} />
            Built for Software Engineers
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-text-primary leading-[1.15] mb-4">
            Turn interview prep into a{' '}
            <span className="text-accent">measurable system.</span>
          </h1>

          <p className="text-text-muted text-[15px] leading-relaxed mb-8">
            Track your technical, communication, and depth scores across mock interviews and follow a tailored AI roadmap.
          </p>

          <div className="rounded-2xl border border-border bg-base p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl border tone-success flex items-center justify-center">
                <TrendingUp size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">Continuous Score Tracking</p>
                <p className="text-xs text-text-muted">Spot weak topics before real interview loops</p>
              </div>
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl border tone-accent flex items-center justify-center">
                <ShieldCheck size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">Private Session History</p>
                <p className="text-xs text-text-muted">Revisit every question, transcript, and ideal outline</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-text-muted">
          Free workspace · Instant AI feedback · No credit card required
        </p>
      </div>

      {/* Right Form Column */}
      <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-[420px] mx-auto animate-slide-up">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-xs shadow-accent">
              IF
            </div>
            <span className="font-bold text-text-primary">
              Interview<span className="text-accent">Forge</span>
            </span>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-7 shadow-card">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-text-primary">Create account</h2>
              <p className="text-sm text-text-muted mt-1">Start practicing interviews in under a minute</p>
            </div>

            {serverError && (
              <div className="mb-5 p-3 rounded-xl border tone-danger text-xs flex items-start gap-2">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full name"
                placeholder="Alex Rivera"
                value={form.name}
                onChange={handleChange('name')}
                error={errors.name}
                autoFocus
              />

              <Input
                label="Email address"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={handleChange('email')}
                error={errors.email}
              />

              <div className="space-y-2">
                <Input
                  label="Password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={handleChange('password')}
                  error={errors.password}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="p-1 text-text-muted hover:text-text-primary transition-colors"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  }
                />

                {form.password && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="h-1 flex-1 rounded-full transition-all duration-300"
                          style={{
                            background: i <= strength.level ? strength.color : 'var(--track-bg)',
                          }}
                        />
                      ))}
                      <span className="text-[11px] font-semibold ml-1" style={{ color: strength.color }}>
                        {strength.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {RULES.map((rule) => {
                        const ok = rule.test(form.password);
                        return (
                          <div
                            key={rule.id}
                            className="flex items-center gap-1.5 text-[11px] font-medium"
                            style={{ color: ok ? 'var(--success-text)' : 'var(--text-muted)' }}
                          >
                            {ok ? <Check size={11} className="flex-shrink-0" /> : <X size={11} className="flex-shrink-0" />}
                            {rule.label}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <Input
                label="Confirm password"
                type={showConfirm ? 'text' : 'password'}
                placeholder="Repeat your password"
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                error={errors.confirmPassword}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    className="p-1 text-text-muted hover:text-text-primary transition-colors"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />

              <Button
                type="submit"
                className="w-full mt-1"
                size="lg"
                isLoading={isLoading}
                disabled={demoLoading}
                loadingText="Creating account..."
                rightIcon={<ArrowRight size={15} />}
              >
                Create account
              </Button>
            </form>

            <div className="flex items-center gap-3 my-5 text-[11px] font-medium text-text-subtle uppercase tracking-wider">
              <div className="flex-1 h-px bg-border" />
              or try without signup
              <div className="flex-1 h-px bg-border" />
            </div>

            <Button
              type="button"
              variant="secondary"
              className="w-full justify-between px-3.5 py-2.5"
              onClick={handleDemoLogin}
              isLoading={demoLoading}
              disabled={isLoading}
              loadingText="Signing into Demo User..."
            >
              <span className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg border tone-accent flex items-center justify-center">
                  <UserCheck size={14} />
                </span>
                <span className="text-left">
                  <span className="block text-xs font-semibold text-text-primary">
                    Explore as Demo User
                  </span>
                  <span className="block text-[11px] font-normal text-text-muted">
                    Instant viewer access — no account needed
                  </span>
                </span>
              </span>
              <ArrowRight size={14} className="text-text-muted" />
            </Button>
          </div>

          <p className="text-center text-sm text-text-muted mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-accent hover:text-accent-hover font-semibold transition-colors">
              Sign in
            </Link>
          </p>

          <p className="text-center text-xs text-text-muted mt-3">
            Want to see what InterviewForge includes?{' '}
            <Link
              to="/features"
              className="text-accent hover:text-accent-hover font-semibold transition-colors"
            >
              Explore all features
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
