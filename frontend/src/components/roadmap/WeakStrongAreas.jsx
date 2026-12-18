import { AlertTriangle, CheckCircle2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const AreaCard = ({ topic, score, trend, type }) => {
  const palette = {
    weak: { color: 'var(--danger)', tone: 'tone-danger' },
    strong: { color: 'var(--success)', tone: 'tone-success' },
    developing: { color: 'var(--accent)', tone: 'tone-accent' },
  };

  const c = palette[type] || palette.developing;
  const pct = Math.round(((score || 0) / 10) * 100);

  return (
    <div className={`rounded-xl border p-3.5 ${c.tone}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-text-primary">{topic}</span>
        <div className="flex items-center gap-1.5">
          {trend === 'improving' && <TrendingUp size={12} style={{ color: 'var(--success)' }} />}
          {trend === 'declining' && <TrendingDown size={12} style={{ color: 'var(--danger)' }} />}
          {(!trend || trend === 'stable') && <Minus size={12} className="text-text-subtle" />}
          <span className="text-xs font-mono font-bold" style={{ color: c.color }}>
            {score ? `${score.toFixed(1)}/10` : 'Priority'}
          </span>
        </div>
      </div>

      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct || 35}%`, background: c.color }}
        />
      </div>
    </div>
  );
};

const WeakStrongAreas = ({ roadmap, topics }) => {
  const weakTopics = topics?.weak || [];
  const strongTopics = topics?.strong || [];
  const devTopics = topics?.developing || [];

  const snapshotWeak = roadmap?.analyticsSnapshot?.weakTopics || [];
  const snapshotStrong = roadmap?.analyticsSnapshot?.strongTopics || [];

  const displayWeak = weakTopics.length
    ? weakTopics
    : snapshotWeak.map((t) => ({ topic: t, avgScore: 0 }));

  const displayStrong = strongTopics.length
    ? strongTopics
    : snapshotStrong.map((t) => ({ topic: t, avgScore: 8 }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border tone-danger flex items-center justify-center">
              <AlertTriangle size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Priority Focus Areas</h3>
              <p className="text-xs text-text-muted">Targeted in your weekly plan</p>
            </div>
          </div>
          {displayWeak.length > 0 && <Badge variant="danger">{displayWeak.length}</Badge>}
        </div>

        {displayWeak.length === 0 ? (
          <p className="text-xs text-text-muted py-3 bg-base rounded-xl text-center border border-border">
            No weak areas identified — keep building consistency!
          </p>
        ) : (
          <div className="space-y-2.5">
            {displayWeak.map((t) => (
              <AreaCard
                key={t.topic}
                topic={t.topic}
                score={t.avgScore}
                trend={t.trend}
                type="weak"
              />
            ))}
          </div>
        )}

        {devTopics.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              Developing
            </p>
            {devTopics.slice(0, 3).map((t) => (
              <AreaCard
                key={t.topic}
                topic={t.topic}
                score={t.avgScore}
                trend={t.trend}
                type="developing"
              />
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border tone-success flex items-center justify-center">
              <CheckCircle2 size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Strong Areas</h3>
              <p className="text-xs text-text-muted">Topics scoring 7.0+</p>
            </div>
          </div>
          {displayStrong.length > 0 && <Badge variant="success">{displayStrong.length}</Badge>}
        </div>

        {displayStrong.length === 0 ? (
          <p className="text-xs text-text-muted py-3 bg-base rounded-xl text-center border border-border">
            Complete more interviews to surface your top strengths.
          </p>
        ) : (
          <div className="space-y-2.5">
            {displayStrong.map((t) => (
              <AreaCard
                key={t.topic}
                topic={t.topic}
                score={t.avgScore}
                trend={t.trend}
                type="strong"
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default WeakStrongAreas;
