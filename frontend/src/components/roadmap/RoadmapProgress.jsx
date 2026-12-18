import { Target, Calendar, TrendingUp, BookOpen, Sparkles } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const ProgressRing = ({ pct, size = 104, stroke = 8 }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const off = c - (safePct / 100) * c;
  const col = safePct >= 70 ? 'var(--success)' : safePct >= 40 ? 'var(--accent)' : 'var(--warning)';

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track-bg)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={col}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold font-mono text-text-primary">{safePct}%</span>
        <span className="text-[10px] font-medium text-text-muted">complete</span>
      </div>
    </div>
  );
};

const RoadmapProgress = ({ roadmap }) => {
  if (!roadmap) return null;

  const {
    title,
    summary,
    targetScore,
    estimatedWeeks,
    progressPct = 0,
    analyticsSnapshot,
    phases = [],
  } = roadmap;

  const totalTasks = phases.reduce(
    (s, p) => s + p.weeks.reduce((ws, w) => ws + (w.dailyTasks?.length || 0), 0),
    0
  );

  const doneTasks = phases.reduce(
    (s, p) =>
      s +
      p.weeks.reduce(
        (ws, w) => ws + (w.dailyTasks?.filter((t) => t.completed)?.length || 0),
        0
      ),
    0
  );

  return (
    <Card className="p-6 sm:p-7">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <ProgressRing pct={progressPct} />

        <div className="flex-1 min-w-0">
          <div className="mb-2">
            <Badge variant="accent">
              <Sparkles size={11} /> AI-Generated Roadmap
            </Badge>
          </div>

          <h2 className="text-xl font-bold text-text-primary leading-snug">{title}</h2>
          <p className="text-sm text-text-muted leading-relaxed mt-1.5 max-w-2xl">{summary}</p>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tone-success text-xs font-medium">
              <Target size={13} /> Target: {targetScore}/10
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tone-accent text-xs font-medium">
              <Calendar size={13} /> {estimatedWeeks} weeks
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tone-warning text-xs font-medium">
              <BookOpen size={13} /> {doneTasks}/{totalTasks} tasks done
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tone-default text-xs font-medium">
              <TrendingUp size={13} /> Baseline {analyticsSnapshot?.avgOverallScore || 0}/10
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default RoadmapProgress;
