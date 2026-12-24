import { TrendingUp, TrendingDown, Minus, Award, Target, Clock, Zap, Timer } from 'lucide-react';
import Card from '../ui/Card';

const formatPacing = (seconds) => {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}m ${secs}s`;
};

const StatCard = ({ icon: Icon, label, value, sub, iconClass, trend }) => (
  <Card className="p-5 flex flex-col gap-3 hover:border-border-strong transition-all">
    <div className="flex items-center justify-between">
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${iconClass}`}>
        <Icon size={17} />
      </div>
      {trend !== undefined && trend !== 0 && (
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${
            trend > 0 ? 'tone-success' : 'tone-danger'
          }`}
        >
          {trend > 0 ? <TrendingUp size={12} /> : trend < 0 ? <TrendingDown size={12} /> : <Minus size={12} />}
          {trend > 0 ? '+' : ''}
          {trend}%
        </span>
      )}
    </div>

    <div>
      <p className="text-xs font-medium text-text-muted">{label}</p>
      <p className="text-2xl sm:text-3xl font-bold font-mono text-text-primary mt-1 leading-none">
        {value}
      </p>
      {sub && <p className="text-xs text-text-muted mt-1.5">{sub}</p>}
    </div>
  </Card>
);

const SummaryCards = ({ overview }) => {
  if (!overview) return null;

  const {
    totalSessions,
    avgOverallScore,
    bestScore,
    improvementPct,
    totalQuestions,
    avgDuration,
    avgPacingSeconds,
    timedAnswersCount,
  } = overview;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      <StatCard
        icon={Zap}
        label="Total Interviews"
        value={totalSessions}
        sub={`${totalQuestions} questions answered`}
        iconClass="tone-accent"
      />
      <StatCard
        icon={Target}
        label="Average Score"
        value={`${avgOverallScore}/10`}
        sub="Across all completed sessions"
        iconClass="tone-success"
        trend={improvementPct}
      />
      <StatCard
        icon={Award}
        label="Personal Best"
        value={`${bestScore}/10`}
        sub="Highest session score"
        iconClass="tone-warning"
      />
      <StatCard
        icon={Clock}
        label="Avg Duration"
        value={`${avgDuration || 0}m`}
        sub="Per interview session"
        iconClass="tone-accent"
      />
      <StatCard
        icon={Timer}
        label="Avg Pacing"
        value={formatPacing(avgPacingSeconds)}
        sub={
          timedAnswersCount > 0
            ? `Per question (${timedAnswersCount} timed)`
            : 'Per question (no timed answers yet)'
        }
        iconClass="tone-success"
      />
    </div>
  );
};

export default SummaryCards;
