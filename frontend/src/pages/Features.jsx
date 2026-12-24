import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Sparkles,
  ArrowRight,
  UserCheck,
  LayoutDashboard,
  AlertCircle,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import {
  FEATURE_CATEGORIES,
  FEATURES,
  HOW_IT_WORKS_STEPS,
} from '../data/featuresData';
import DashboardLayout from '../components/layout/DashboardLayout';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

const FeaturesInner = ({
  user,
  demoLoading,
  demoError,
  onTryDemo,
  onGoSignUp,
  onGoDashboard,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const query = search.trim().toLowerCase();

  const categoryMap = useMemo(
    () => new Map(FEATURE_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const filteredFeatures = useMemo(
    () =>
      FEATURES.filter((feature) => {
        const matchesCat =
          activeCategory === 'all' || feature.category === activeCategory;
        if (!matchesCat) return false;
        if (!query) return true;
        const catLabel = categoryMap.get(feature.category)?.label || '';
        return (
          feature.name.toLowerCase().includes(query) ||
          feature.description.toLowerCase().includes(query) ||
          catLabel.toLowerCase().includes(query)
        );
      }),
    [activeCategory, query, categoryMap]
  );

  const groupedSections = useMemo(() => {
    return FEATURE_CATEGORIES.map((cat) => ({
      ...cat,
      items: filteredFeatures.filter((f) => f.category === cat.id),
    })).filter((section) => section.items.length > 0);
  }, [filteredFeatures]);

  const categoryCounts = useMemo(() => {
    const counts = { all: FEATURES.length };
    FEATURE_CATEGORIES.forEach((c) => {
      counts[c.id] = FEATURES.filter((f) => f.category === c.id).length;
    });
    return counts;
  }, []);

  return (
    <div className="space-y-10 page-enter">
      {/* Hero Section */}
      <Card className="p-7 sm:p-10 relative overflow-hidden" elevated>
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            backgroundImage:
              'radial-gradient(circle at 10% 15%, var(--accent-glow), transparent 45%), radial-gradient(circle at 90% 85%, var(--success-subtle), transparent 40%)',
          }}
        />
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border tone-accent text-xs font-semibold">
            <Sparkles size={12} />
            Everything Inside InterviewForge
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-text-primary leading-tight">
            Built for realistic, measurable interview preparation.
          </h1>

          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            Practice targeted Q&amp;A, coding challenges, speech delivery, and real-time voice interviews with deterministic scoring and tailored study plans.
          </p>

          {demoError && (
            <div className="p-3 rounded-xl border tone-danger text-xs flex items-center gap-2 max-w-md">
              <AlertCircle size={14} className="flex-shrink-0" />
              <span>{demoError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {user ? (
              <Button
                size="lg"
                onClick={onGoDashboard}
                leftIcon={<LayoutDashboard size={16} />}
                rightIcon={<ArrowRight size={15} />}
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button
                  size="lg"
                  onClick={onTryDemo}
                  isLoading={demoLoading}
                  loadingText="Opening Demo..."
                  leftIcon={<UserCheck size={16} />}
                  rightIcon={<ArrowRight size={15} />}
                >
                  Try Demo
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={onGoSignUp}
                  disabled={demoLoading}
                >
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* How It Works Section */}
      <section aria-labelledby="how-it-works-heading" className="space-y-4">
        <div>
          <h2
            id="how-it-works-heading"
            className="text-xl font-bold tracking-tight text-text-primary"
          >
            How it works
          </h2>
          <p className="text-sm text-text-muted mt-0.5">
            Four steps from configuring your interview loop to reviewing detailed feedback.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <Card key={item.step} className="p-5 flex flex-col gap-2.5">
              <span className="inline-flex w-fit px-2.5 py-0.5 rounded-lg border tone-accent font-mono text-xs font-bold">
                Step {item.step}
              </span>
              <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
              <p className="text-xs text-text-muted leading-relaxed">{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Search & Category Filter */}
      <section aria-labelledby="features-directory-heading" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2
              id="features-directory-heading"
              className="text-xl font-bold tracking-tight text-text-primary"
            >
              All Platform Features
            </h2>
            <p className="text-sm text-text-muted mt-0.5">
              Showing {filteredFeatures.length} of {FEATURES.length} working capabilities
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search features (e.g. Judge0, PDF, WPM)..."
              aria-label="Search features"
              className="input-base pl-10 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text-primary transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter features by category"
        >
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
              activeCategory === 'all'
                ? 'bg-accent text-white border-accent shadow-sm'
                : 'bg-surface border-border text-text-muted hover:text-text-primary hover:border-border-strong'
            }`}
          >
            All <span className="font-mono opacity-80 ml-1">{categoryCounts.all}</span>
          </button>

          {FEATURE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  active
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-surface border-border text-text-muted hover:text-text-primary hover:border-border-strong'
                }`}
              >
                {cat.label}{' '}
                <span className="font-mono opacity-80 ml-1">{categoryCounts[cat.id]}</span>
              </button>
            );
          })}
        </div>

        {/* Grouped Feature Cards */}
        {groupedSections.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-text-primary">
              No features match &ldquo;{search}&rdquo;
            </p>
            <p className="text-xs text-text-muted">
              Try another keyword or clear your active category filter.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setActiveCategory('all');
              }}
            >
              Reset filters
            </Button>
          </Card>
        ) : (
          <div className="space-y-8">
            {groupedSections.map((group) => (
              <div key={group.id} className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-text-primary">
                        {group.label}
                      </h3>
                      <Badge variant="default" className="font-mono">
                        {group.items.length}
                      </Badge>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5">{group.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.items.map((feature) => {
                    const Icon = feature.icon;
                    return (
                      <Card
                        key={feature.id}
                        className="p-5 flex flex-col gap-3 hover:border-border-strong transition-colors"
                      >
                        <div className="w-9 h-9 rounded-xl border tone-accent flex items-center justify-center flex-shrink-0">
                          <Icon size={17} />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-text-primary">
                            {feature.name}
                          </h4>
                          <p className="text-xs text-text-muted leading-relaxed mt-1">
                            {feature.description}
                          </p>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const Features = () => {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const handleTryDemo = async () => {
    setDemoError('');
    setDemoLoading(true);
    try {
      await loginDemo();
    } catch (err) {
      setDemoError(err.message || 'Demo login failed. Please try again.');
    } finally {
      setDemoLoading(false);
    }
  };

  const innerProps = {
    user,
    demoLoading,
    demoError,
    onTryDemo: handleTryDemo,
    onGoSignUp: () => navigate('/register'),
    onGoDashboard: () => navigate('/dashboard'),
  };

  if (user) {
    return (
      <DashboardLayout>
        <FeaturesInner {...innerProps} />
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-base flex flex-col">
      {/* Public Header */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/features" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-xs shadow-accent flex-shrink-0">
              IF
            </div>
            <span className="font-bold text-[15px] tracking-tight text-text-primary truncate">
              Interview<span className="text-accent">Forge</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle variant="segmented" compact />
            <Link
              to="/login"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
            >
              Sign in
            </Link>
            <Link to="/register">
              <Button size="sm">Sign Up</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <FeaturesInner {...innerProps} />
      </main>
    </div>
  );
};

export default Features;
