import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import useTheme from '../../hooks/useTheme';
import Card from '../ui/Card';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;

  return (
    <div className="bg-surface border border-border rounded-xl px-3 py-2 shadow-card-lg text-xs">
      <p className="font-semibold text-text-primary">{d.company}</p>
      <p className="text-text-muted">
        {d.sessions} session{d.sessions !== 1 ? 's' : ''}
      </p>
      {d.avgScore > 0 && (
        <p className="font-mono font-semibold mt-0.5" style={{ color: 'var(--success-text)' }}>
          Avg: {d.avgScore}/10
        </p>
      )}
    </div>
  );
};

const CompanyBreakdown = ({ companies }) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? ['#6C63FF', '#00D9A3', '#FFB547', '#60A5FA', '#EC4899', '#A78BFA']
    : ['#635BFF', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6'];

  if (!companies?.length) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-text-muted">
          Practice across companies to view company-wise breakdown.
        </p>
      </Card>
    );
  }

  const top6 = companies.slice(0, 6);
  const others = companies.slice(6);
  const chartData = others.length
    ? [...top6, { company: 'Others', sessions: others.reduce((s, c) => s + c.sessions, 0), avgScore: 0 }]
    : top6;

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold text-text-primary">By Company</h3>
      <p className="text-xs text-text-muted mb-5">Session count & average score per company</p>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="w-36 h-36 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="sessions"
                nameKey="company"
                cx="50%"
                cy="50%"
                innerRadius={42}
                outerRadius={64}
                paddingAngle={3}
                strokeWidth={0}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex-1 w-full divide-y divide-border">
          {chartData.map((c, i) => (
            <div key={c.company} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: colors[i % colors.length] }}
                />
                <span className="text-sm font-medium text-text-primary truncate">{c.company}</span>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-2">
                <span className="text-xs text-text-muted">{c.sessions}×</span>
                {c.avgScore > 0 && (
                  <span
                    className="text-xs font-mono font-semibold"
                    style={{ color: colors[i % colors.length] }}
                  >
                    {c.avgScore}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default CompanyBreakdown;
