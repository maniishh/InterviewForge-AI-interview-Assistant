import { ExternalLink, BookOpen, Video, Globe, GraduationCap } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const TYPE_ICONS = {
  book: BookOpen,
  video: Video,
  platform: Globe,
  course: GraduationCap,
};

const PRIORITY_STYLE = {
  'must-have': { variant: 'danger', label: 'Must-have' },
  recommended: { variant: 'warning', label: 'Recommended' },
  optional: { variant: 'default', label: 'Optional' },
};

const KeyResources = ({ resources = [] }) => {
  if (!resources.length) return null;

  const groups = [
    { key: 'must-have', title: 'Must-Have', items: resources.filter((r) => r.priority === 'must-have') },
    { key: 'recommended', title: 'Recommended', items: resources.filter((r) => r.priority === 'recommended') },
    { key: 'optional', title: 'Optional', items: resources.filter((r) => r.priority === 'optional') },
  ].filter((g) => g.items.length > 0);

  return (
    <Card className="p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">Key Resources</h3>
        <p className="text-xs text-text-muted mt-0.5">Curated for your specific gaps</p>
      </div>

      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.key} className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {group.title}
            </p>
            {group.items.map((resource) => {
              const Icon = TYPE_ICONS[resource.type] || Globe;
              const priority = PRIORITY_STYLE[resource.priority] || PRIORITY_STYLE.optional;

              return (
                <div
                  key={resource.name}
                  onClick={() => resource.url && window.open(resource.url, '_blank', 'noopener,noreferrer')}
                  className={`p-3 rounded-xl bg-base border border-border flex items-start gap-3 transition-colors ${
                    resource.url ? 'cursor-pointer hover:border-accent hover:bg-surface' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg border tone-accent flex items-center justify-center flex-shrink-0">
                    <Icon size={15} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text-primary inline-flex items-center gap-1 truncate">
                        {resource.name}
                        {resource.url && <ExternalLink size={11} className="text-text-subtle flex-shrink-0" />}
                      </span>
                      <Badge variant={priority.variant}>{priority.label}</Badge>
                    </div>
                    {resource.reason && (
                      <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                        {resource.reason}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
};

export default KeyResources;
