import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Zap,
  Trophy,
  Target,
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const CATEGORY_VARIANT = {
  technical: { variant: 'technical', label: 'Technical' },
  behavioral: { variant: 'behavioral', label: 'Behavioral' },
  'system-design': { variant: 'system-design', label: 'System Design' },
  practice: { variant: 'default', label: 'Practice' },
};

const DIFFICULTY_DOT = {
  easy: { color: 'var(--success)', label: 'Easy' },
  medium: { color: 'var(--warning)', label: 'Medium' },
  hard: { color: 'var(--danger)', label: 'Hard' },
};

const TaskRow = ({ task, onComplete, roadmapId, week }) => {
  const cat = CATEGORY_VARIANT[task.category] || CATEGORY_VARIANT.practice;
  const diff = DIFFICULTY_DOT[task.difficulty] || DIFFICULTY_DOT.medium;

  return (
    <div
      className={`flex items-start gap-3 py-3.5 border-b border-border last:border-b-0 transition-opacity ${
        task.completed ? 'opacity-60' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => !task.completed && onComplete(roadmapId, week, task.day)}
        className={`mt-0.5 flex-shrink-0 transition-colors ${
          task.completed
            ? 'cursor-default'
            : 'text-text-subtle hover:text-accent cursor-pointer'
        }`}
        style={task.completed ? { color: 'var(--success)' } : undefined}
        aria-label={task.completed ? `${task.day} completed` : `Mark ${task.day} task complete`}
      >
        {task.completed ? <CheckCircle2 size={19} /> : <Circle size={19} />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            {task.day}
          </span>
          <Badge variant={cat.variant}>{cat.label}</Badge>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: diff.color }}>
            ● {diff.label}
          </span>
        </div>

        <p
          className={`text-sm leading-snug ${
            task.completed ? 'line-through text-text-muted' : 'text-text-primary font-medium'
          }`}
        >
          {task.task}
        </p>

        <div className="flex items-center gap-4 flex-wrap mt-1.5 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={11} />
            {task.duration}
          </span>
          {task.resource && (
            <span className="inline-flex items-center gap-1 text-accent">
              <ExternalLink size={11} />
              {task.resource.length > 60
                ? `${task.resource.substring(0, 60)}...`
                : task.resource}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const WeekCard = ({ week, isCurrentWeek, onTaskComplete, roadmapId }) => {
  const [open, setOpen] = useState(isCurrentWeek);

  const completedTasks = week.dailyTasks?.filter((t) => t.completed)?.length || 0;
  const totalTasks = week.dailyTasks?.length || 0;
  const weekPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const isComplete = totalTasks > 0 && weekPct === 100;

  return (
    <Card
      className="overflow-hidden transition-colors"
      style={
        isCurrentWeek
          ? { borderColor: 'var(--accent-border)' }
          : isComplete
          ? { borderColor: 'var(--success-border)' }
          : undefined
      }
    >
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full px-5 py-4 flex items-center gap-3.5 text-left hover:bg-elevated/60 transition-colors"
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 border ${
            isCurrentWeek
              ? 'tone-accent'
              : isComplete
              ? 'tone-success'
              : 'tone-default'
          }`}
        >
          W{week.week}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-text-primary">{week.theme}</span>
            {isCurrentWeek && <Badge variant="accent">Current</Badge>}
            {isComplete && <Badge variant="success">Completed</Badge>}
          </div>

          <div className="flex items-center gap-2.5 mt-1.5">
            <div className="h-1.5 w-28 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${weekPct}%`,
                  background: isComplete ? 'var(--success)' : 'var(--accent)',
                }}
              />
            </div>
            <span className="text-[11px] font-mono text-text-muted">
              {completedTasks}/{totalTasks} tasks
            </span>
          </div>
        </div>

        {open ? (
          <ChevronUp size={16} className="text-text-muted flex-shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-text-muted flex-shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-5 pb-5 pt-4 border-t border-border bg-base/50 space-y-4">
          {week.goal && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border tone-accent">
              <Zap size={14} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Week Goal
                </p>
                <p className="text-xs sm:text-sm text-text-primary mt-0.5">{week.goal}</p>
              </div>
            </div>
          )}

          <div className="bg-surface border border-border rounded-xl px-4">
            {(week.dailyTasks || []).map((task) => (
              <TaskRow
                key={`${week.week}-${task.day}`}
                task={task}
                week={week.week}
                roadmapId={roadmapId}
                onComplete={onTaskComplete}
              />
            ))}
          </div>

          {(week.weeklyChallenge || week.successMetric) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {week.weeklyChallenge && (
                <div className="p-3 rounded-xl bg-surface border border-border flex items-start gap-2">
                  <Trophy size={14} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--warning)' }} />
                  <div>
                    <p className="text-[11px] font-semibold text-text-muted">Weekly Challenge</p>
                    <p className="text-xs text-text-primary mt-0.5">{week.weeklyChallenge}</p>
                  </div>
                </div>
              )}
              {week.successMetric && (
                <div className="p-3 rounded-xl bg-surface border border-border flex items-start gap-2">
                  <Target size={14} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--success)' }} />
                  <div>
                    <p className="text-[11px] font-semibold text-text-muted">Success Metric</p>
                    <p className="text-xs text-text-primary mt-0.5">{week.successMetric}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

const WeekPlan = ({ roadmap, onTaskComplete, currentWeek }) => {
  if (!roadmap?.phases?.length) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-text-primary">Weekly Learning Plan</h2>

      <div className="space-y-5">
        {roadmap.phases.map((phase) => (
          <div key={phase.phase} className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default">Phase {phase.phase}</Badge>
              <h3 className="text-sm font-semibold text-text-primary">{phase.title}</h3>
              {phase.weekRange && (
                <span className="text-xs text-text-muted">· {phase.weekRange}</span>
              )}
            </div>

            <div className="space-y-3">
              {(phase.weeks || []).map((week) => (
                <WeekCard
                  key={week.week}
                  week={week}
                  isCurrentWeek={week.week === currentWeek}
                  onTaskComplete={onTaskComplete}
                  roadmapId={roadmap.id || roadmap._id}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WeekPlan;
