import { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import useTheme from '../../hooks/useTheme';
import Card from '../ui/Card';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;

  return (
    <div className="bg-surface border border-border rounded-xl p-3 shadow-card-lg min-w-[180px]">
      <p className="text-xs font-semibold text-text-primary mb-2 pb-1.5 border-b border-border">
        Session #{label} {d?.company ? `· ${d.company}` : ''}
      </p>
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={p.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-text-muted">
              <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="font-mono font-bold text-text-primary">
              {p.value?.toFixed(1)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ScoreTrendChart = ({ trends }) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const lines = useMemo(
    () => [
      { key: 'overallScore', label: 'Overall', color: isDark ? '#F0EFF8' : '#172033', dash: false },
      { key: 'avgTechnicalScore', label: 'Technical', color: isDark ? '#6C63FF' : '#635BFF', dash: false },
      { key: 'avgCommunicationScore', label: 'Communication', color: isDark ? '#00D9A3' : '#10B981', dash: false },
      { key: 'avgDepthScore', label: 'Depth', color: isDark ? '#FFB547' : '#F59E0B', dash: false },
      { key: 'movingAvg', label: '3-Session Avg', color: '#EC4899', dash: true },
    ],
    [isDark]
  );

  const [visible, setVisible] = useState({
    overallScore: true,
    avgTechnicalScore: true,
    avgCommunicationScore: true,
    avgDepthScore: false,
    movingAvg: true,
  });

  const toggle = (key) => setVisible((p) => ({ ...p, [key]: !p[key] }));

  if (!trends?.length) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-text-muted">Complete more interviews to see your score trends.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Performance & Dimension Trends
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {trends.length} completed session{trends.length !== 1 ? 's' : ''} · toggle metrics below
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {lines.map((l) => {
            const on = visible[l.key];
            return (
              <button
                key={l.key}
                type="button"
                onClick={() => toggle(l.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                  on
                    ? 'bg-surface border-border-strong text-text-primary shadow-sm'
                    : 'bg-base border-border text-text-subtle hover:text-text-muted'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    background: on ? l.color : 'var(--border-strong)',
                  }}
                />
                {l.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trends} margin={{ top: 8, right: 12, left: -22, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="sessionNumber"
              tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
            />
            <YAxis
              domain={[0, 10]}
              tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              ticks={[0, 2, 4, 6, 8, 10]}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={7}
              stroke={isDark ? '#00D9A3' : '#10B981'}
              strokeDasharray="4 4"
              strokeOpacity={0.5}
              label={{
                value: 'Target 7.0',
                fill: isDark ? '#00D9A3' : '#10B981',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />

            {lines.map(
              (l) =>
                visible[l.key] && (
                  <Line
                    key={l.key}
                    type="monotone"
                    dataKey={l.key}
                    name={l.label}
                    stroke={l.color}
                    strokeWidth={l.key === 'overallScore' ? 2.5 : 2}
                    strokeDasharray={l.dash ? '5 5' : undefined}
                    dot={{ r: 3, fill: l.color, strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 0, fill: l.color }}
                  />
                )
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default ScoreTrendChart;
