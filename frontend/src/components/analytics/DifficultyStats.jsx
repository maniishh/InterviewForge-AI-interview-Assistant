import Card from '../ui/Card';

const DIFFICULTY_CONFIG = {
  easy: { label: 'Entry Level', color: 'var(--success)', order: 1 },
  medium: { label: 'Mid Level', color: 'var(--accent)', order: 2 },
  hard: { label: 'Senior Level', color: 'var(--warning)', order: 3 },
};

const DimensionRow = ({ label, value, color, max = 10 }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-xs">
      <span className="text-text-muted">{label}</span>
      <span className="font-mono font-semibold text-text-primary">{value || 0}</span>
    </div>
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{
          width: `${((value || 0) / max) * 100}%`,
          background: color,
        }}
      />
    </div>
  </div>
);

const DifficultyCard = ({ data }) => {
  const config = DIFFICULTY_CONFIG[data.difficulty] || DIFFICULTY_CONFIG.medium;

  return (
    <div className="rounded-xl bg-base border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: config.color }} />
          <span className="text-xs font-semibold text-text-primary">{config.label}</span>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold font-mono leading-none" style={{ color: config.color }}>
            {data.avgOverallScore || 0}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            {data.sessions} session{data.sessions !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <DimensionRow label="Technical" value={data.avgTechnicalScore} color={config.color} />
        <DimensionRow label="Communication" value={data.avgCommunicationScore} color={config.color} />
        <DimensionRow label="Depth" value={data.avgDepthScore} color={config.color} />
      </div>
    </div>
  );
};

const DifficultyStats = ({ breakdown }) => {
  if (!breakdown?.length) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-text-muted">
          Complete sessions across difficulty levels to compare scores.
        </p>
      </Card>
    );
  }

  const sorted = [...breakdown].sort(
    (a, b) =>
      (DIFFICULTY_CONFIG[a.difficulty]?.order || 0) -
      (DIFFICULTY_CONFIG[b.difficulty]?.order || 0)
  );

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold text-text-primary">Score Distribution by Difficulty</h3>
      <p className="text-xs text-text-muted mb-5">Performance across seniority levels</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sorted.map((d) => (
          <DifficultyCard key={d.difficulty} data={d} />
        ))}
      </div>
    </Card>
  );
};

export default DifficultyStats;
