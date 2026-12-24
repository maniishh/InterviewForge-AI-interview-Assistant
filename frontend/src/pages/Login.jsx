import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Brain,
  BarChart3,
  Map,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Mic,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ThemeToggle from '../components/ui/ThemeToggle';

const FEATURES = [
  {
    icon: Brain,
    title: 'Role & Company-Specific Questions',
    desc: 'RAG-enhanced technical, behavioral, and system design prompts tailored to your target bar.',
  },
  {
    icon: BarChart3,
    title: '4-Dimension AI Evaluation',
    desc: 'Deterministic scoring across technical accuracy, communication clarity, and depth.',
  },
  {
    icon: Map,
    title: 'Adaptive Study Roadmap',
    desc: 'Weekly action plans generated directly from your weak topics and interview trends.',
  },
];

const Login = () => {
  const { login, loginDemo } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.password) e.password = 'Password is required';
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
      await login(form.email, form.password);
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
      {/* Top-right compact theme switcher */}
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle variant="segmented" compact />
      </div>

      {/* Left Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between w-[48%] bg-surface border-r border-border p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-70"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 18%, var(--accent-glow), transparent 42%), radial-gradient(circle at 88% 82%, var(--success-subtle), transparent 40%)',
          }}
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-sm shadow-accent">
            IF
          </div>
          <span className="text-lg font-bold tracking-tight text-text-primary">
            Interview<span className="text-accent">Forge</span>
          </span>
        </div>

        {/* Center Content */}
        <div className="relative z-10 my-auto py-8 max-w-lg">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border tone-accent text-xs font-semibold mb-5">
            <Sparkles size={12} />
            AI Interview Preparation Platform
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-text-primary leading-[1.15] mb-4">
            Practice smarter.
            <br />
            Walk into every interview{' '}
            <span className="text-accent">prepared.</span>
          </h1>

          <p className="text-text-muted text-[15px] leading-relaxed mb-8">
            Simulate real technical, behavioral, and system design rounds with structured AI scoring and personalized study roadmaps.
          </p>

          {/* Minimal Product Visual Mockup */}
          <div className="rounded-2xl border border-border bg-base p-4 mb-8 shadow-card">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--success)' }} />
                <span className="text-xs font-semibold text-text-primary">
                  Stripe · System Design Evaluation
                </span>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md border tone-accent">
                8.4 / 10
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-3">
              {[
                { label: 'Technical', score: '8.5' },
                { label: 'Clarity', score: '8.5' },
                { label: 'Depth', score: '8.2' },
              ].map((item) => (
                <div key={item.label} className="bg-surface border border-border rounded-xl px-3 py-2">
                  <p className="text-[11px] text-text-muted">{item.label}</p>
                  <p className="text-sm font-mono font-bold text-text-primary mt-0.5">{item.score}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs border tone-success rounded-xl px-3 py-2">
              <CheckCircle2 size={14} className="flex-shrink-0" />
              <span>Strong idempotency key storage & transactional replay handling</span>
            </div>
          </div>

          {/* Features */}
          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg border tone-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={15} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{title}</p>
                  <p className="text-xs text-text-muted leading-relaxed mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Meta */}
        <div className="relative z-10 flex items-center gap-6 pt-6 border-t border-border text-xs text-text-muted">
          <span className="flex items-center gap-1.5">
            <Mic size={13} className="text-accent" /> Voice & text interviews
          </span>
          <span>•</span>
          <span>RAG-powered question bank</span>
          <span>•</span>
          <span>Real-time analytics</span>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-[400px] mx-auto animate-slide-up">
          {/* Mobile Brand */}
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
              <h2 className="text-2xl font-bold tracking-tight text-text-primary">
                Welcome back
              </h2>
              <p className="text-sm text-text-muted mt-1">
                Sign in to your InterviewForge workspace
              </p>
            </div>

            {serverError && (
              <div className="mb-5 p-3 rounded-xl border tone-danger text-xs flex items-start gap-2">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={handleChange('email')}
                error={errors.email}
                autoComplete="email"
                autoFocus
              />

              <Input
                label="Password"
                type={showPass ? 'text' : 'password'}
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange('password')}
                error={errors.password}
                autoComplete="current-password"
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

              <Button
                type="submit"
                className="w-full mt-1"
                size="lg"
                isLoading={isLoading}
                disabled={demoLoading}
                loadingText="Signing in..."
                rightIcon={<ArrowRight size={15} />}
              >
                Sign in
              </Button>
            </form>

            {/* Secondary Demo Access */}
            <div className="flex items-center gap-3 my-5 text-[11px] font-medium text-text-subtle uppercase tracking-wider">
              <div className="flex-1 h-px bg-border" />
              or explore instantly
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
                    Continue as Demo User
                  </span>
                  <span className="block text-[11px] font-normal text-text-muted">
                    Pre-loaded sessions & analytics
                  </span>
                </span>
              </span>
              <ArrowRight size={14} className="text-text-muted" />
            </Button>
          </div>

          <p className="text-center text-sm text-text-muted mt-6">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="text-accent hover:text-accent-hover font-semibold transition-colors"
            >
              Create free account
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

export default Login;
