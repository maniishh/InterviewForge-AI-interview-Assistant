import { Code2, MessageSquare, Network } from 'lucide-react';
import Card from '../ui/Card';

const TYPE_CONFIG = {
  technical: { label: 'Technical', color: 'var(--accent)', icon: Code2 },
  behavioral: { label: 'Behavioral', color: 'var(--warning)', icon: MessageSquare },
  systemDesign: { label: 'System Design', color: 'var(--success)', icon: Network },
};

const QuestionTypeStats = ({ overview }) => {
  if (!overview) return null;

  const {
    totalTechnical = 0,
    totalBehavioral = 0,
    totalSystemDesign = 0,
  } = overview;

  const total = totalTechnical + totalBehavioral + totalSystemDesign;

  const types = [
    { key: 'technical', count: totalTechnical },
    { key: 'behavioral', count: totalBehavioral },
    { key: 'systemDesign', count: totalSystemDesign },
  ];

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-semibold text-text-primary">Questions by Format</h3>
          <p className="text-xs text-text-muted">{total} total questions answered</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {types.map(({ key, count }) => {
          const config = TYPE_CONFIG[key];
          const Icon = config.icon;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <div key={key} className="p-4 rounded-xl bg-base border border-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon size={15} style={{ color: config.color }} />
                  <span className="text-xs font-semibold text-text-primary">{config.label}</span>
                </div>
                <span className="text-xs font-mono text-text-muted">{pct}%</span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-text-primary">{count}</span>
                <span className="text-[11px] text-text-muted">questions</span>
              </div>

              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: config.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default QuestionTypeStats;
