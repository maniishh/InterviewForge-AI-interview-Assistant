import { Sun, Moon, Monitor } from 'lucide-react';
import useTheme from '../../hooks/useTheme';

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun, desc: 'Clean high-contrast daylight workspace' },
  { id: 'dark', label: 'Dark', icon: Moon, desc: 'Deep Obsidian dark SaaS workspace' },
  { id: 'system', label: 'System', icon: Monitor, desc: 'Follow your OS appearance setting' },
];

const ThemeToggle = ({ variant = 'segmented', compact = false }) => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  if (variant === 'icon') {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    const Icon = resolvedTheme === 'dark' ? Sun : Moon;
    return (
      <button
        type="button"
        onClick={() => setTheme(next)}
        title={`Switch to ${next} mode`}
        aria-label={`Switch to ${next} mode`}
        className="p-2 rounded-xl border border-border bg-surface hover:bg-elevated text-text-muted hover:text-text-primary transition-colors"
      >
        <Icon size={16} />
      </button>
    );
  }

  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {OPTIONS.map(({ id, label, icon: Icon, desc }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              aria-pressed={active}
              className={`p-4 rounded-xl border text-left transition-all duration-150 ${
                active
                  ? 'border-accent bg-accent-subtle shadow-sm'
                  : 'border-border bg-base hover:border-border-strong hover:bg-surface'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    active ? 'bg-accent text-white' : 'bg-surface border border-border text-text-muted'
                  }`}
                >
                  <Icon size={15} />
                </div>
                {active && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                    Active
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-text-primary">{label}</p>
              <p className="text-xs text-text-muted mt-0.5 leading-snug">{desc}</p>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center bg-base border border-border rounded-xl p-1 gap-0.5 ${
        compact ? '' : 'w-full'
      }`}
      role="group"
      aria-label="Theme selection"
    >
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-pressed={active}
            title={`${label} theme`}
            className={`flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all ${
              compact ? 'px-2.5 py-1.5' : 'flex-1 py-1.5 px-2'
            } ${
              active
                ? 'bg-surface text-accent shadow-sm font-semibold border border-border/70'
                : 'text-text-muted hover:text-text-primary border border-transparent'
            }`}
          >
            <Icon size={13} />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
};

export default ThemeToggle;
