import { Users, CalendarClock } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const BehavioralPlan = ({ plan, mockSchedule }) => {
  if (!plan?.topics?.length) return null;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl border tone-warning flex items-center justify-center">
          <Users size={15} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Behavioral Plan</h3>
          <p className="text-xs text-text-muted">
            {plan.starStories || 8} STAR stories · {plan.practiceFrequency}
          </p>
        </div>
      </div>

      {plan.focus && (
        <div className="p-3 rounded-xl border tone-warning text-xs leading-relaxed">
          {plan.focus}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(plan.topics || []).map((topic) => (
          <Badge key={topic} variant="warning">
            {topic}
          </Badge>
        ))}
      </div>

      {mockSchedule && (
        <div className="p-3.5 rounded-xl border tone-accent space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <CalendarClock size={13} />
            Mock Interview Cadence
          </div>
          <p className="text-xs font-medium text-text-primary">
            Starts week {mockSchedule.startingWeek} · {mockSchedule.frequency}
          </p>
          {mockSchedule.focus && (
            <p className="text-[11px] text-text-muted">{mockSchedule.focus}</p>
          )}
        </div>
      )}
    </Card>
  );
};

export default BehavioralPlan;
