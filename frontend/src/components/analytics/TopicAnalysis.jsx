import { TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const TrendIcon = ({ trend }) => {
  if (trend === 'improving') return <TrendingUp size={13} style={{ color: 'var(--success)' }} />;
  if (trend === 'declining') return <TrendingDown size={13} style={{ color: 'var(--danger)' }} />;
  return <Minus size={13} className="text-text-subtle" />;
};

const TopicBar = ({ topic, avgScore, attempts, trend, type }) => {
  const barColor =
    type === 'strong' ? 'var(--success)' : type === 'weak' ? 'var(--danger)' : 'var(--accent)';
  const pct = Math.round(((avgScore || 0) / 10) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <TrendIcon trend={trend} />
          <span className="text-sm font-medium text-text-primary truncate">{topic}</span>
          <span className="text-[11px] font-mono text-text-subtle">×{attempts}</span>
        </div>
        <span className="text-xs font-mono font-bold" style={{ color: barColor }}>
          {(avgScore || 0).toFixed(1)}
        </span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
    </div>
  );
};

const TopicAnalysis = ({ topics }) => {
  const { weak = [], strong = [], developing = [] } = topics || {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border tone-danger flex items-center justify-center">
              <AlertTriangle size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Focus Areas</h3>
              <p className="text-xs text-text-muted">Topics scoring below 5.5</p>
            </div>
          </div>
          {weak.length > 0 && <Badge variant="danger">{weak.length}</Badge>}
        </div>

        {weak.length === 0 ? (
          <p className="text-xs text-text-muted py-4 text-center bg-base rounded-xl border border-border">
            No weak topics detected — great consistency!
          </p>
        ) : (
          <div className="space-y-4">
            {weak.map((t) => (
              <TopicBar key={t.topic} {...t} type="weak" />
            ))}
          </div>
        )}

        {developing.length > 0 && (
          <div className="mt-5 pt-4 border-t border-border space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              Developing (5.5 – 6.9)
            </p>
            {developing.slice(0, 3).map((t) => (
              <TopicBar key={t.topic} {...t} type="developing" />
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border tone-success flex items-center justify-center">
              <CheckCircle2 size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Strong Areas</h3>
              <p className="text-xs text-text-muted">Topics scoring 7.0 or higher</p>
            </div>
          </div>
          {strong.length > 0 && <Badge variant="success">{strong.length}</Badge>}
        </div>

        {strong.length === 0 ? (
          <p className="text-xs text-text-muted py-4 text-center bg-base rounded-xl border border-border">
            Score 7.0+ on a topic to highlight it here.
          </p>
        ) : (
          <div className="space-y-4">
            {strong.map((t) => (
              <TopicBar key={t.topic} {...t} type="strong" />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default TopicAnalysis;
