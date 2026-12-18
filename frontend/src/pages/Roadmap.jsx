import { useNavigate } from 'react-router-dom';
import { Sparkles, RefreshCw, Map, ChevronRight } from 'lucide-react';
import useRoadmap from '../hooks/useRoadmap';
import useAnalytics from '../hooks/useAnalytics';
import RoadmapProgress from '../components/roadmap/RoadmapProgress';
import WeakStrongAreas from '../components/roadmap/WeakStrongAreas';
import WeekPlan from '../components/roadmap/WeekPlan';
import KeyResources from '../components/roadmap/KeyResources';
import BehavioralPlan from '../components/roadmap/BehavioralPlan';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Skeleton from '../components/ui/Skeleton';

const SkeletonRoadmap = () => (
  <div className="space-y-5">
    <Skeleton className="h-40" />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Skeleton className="h-48" />
      <Skeleton className="h-48" />
    </div>
    <Skeleton className="h-64" />
  </div>
);

const EmptyRoadmap = ({ onGenerate, isGenerating, hasInterviews, onStart }) => (
  <Card className="p-12 text-center max-w-xl mx-auto my-8">
    <div className="w-12 h-12 rounded-2xl border tone-accent flex items-center justify-center mx-auto mb-4">
      <Map size={22} />
    </div>

    <h2 className="text-xl font-bold text-text-primary mb-2">
      {hasInterviews ? 'Generate Your AI Roadmap' : 'Complete an Interview First'}
    </h2>

    <p className="text-sm text-text-muted leading-relaxed mb-6">
      {hasInterviews
        ? 'Our AI will analyze your completed interviews and generate a personalized weekly study plan targeting your weak topics.'
        : 'Complete at least one mock interview to unlock your personalized AI study roadmap.'}
    </p>

    {hasInterviews ? (
      <Button
        onClick={onGenerate}
        isLoading={isGenerating}
        loadingText="Generating personalized roadmap..."
        leftIcon={<Sparkles size={15} />}
        rightIcon={<ChevronRight size={15} />}
      >
        Generate My Roadmap
      </Button>
    ) : (
      <Button onClick={onStart} leftIcon={<Sparkles size={15} />}>
        Start an Interview
      </Button>
    )}
  </Card>
);

const Roadmap = () => {
  const navigate = useNavigate();

  const {
    roadmap,
    isLoading,
    isGenerating,
    error,
    hasRoadmap,
    progressPct,
    currentWeek,
    generateRoadmap,
    markTaskComplete,
    refetch,
  } = useRoadmap();

  const { overview, topics } = useAnalytics();
  const hasInterviews = (overview?.totalSessions || 0) >= 1;

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            AI Learning Roadmap
          </h1>
          <p className="text-sm text-text-muted mt-0.5">
            {hasRoadmap
              ? `Week ${currentWeek} · ${progressPct}% complete`
              : 'Personalized weekly study plan built from your interview results'}
          </p>
        </div>

        {hasRoadmap && (
          <Button
            variant="secondary"
            size="sm"
            onClick={generateRoadmap}
            isLoading={isGenerating}
            loadingText="Regenerating..."
            leftIcon={<RefreshCw size={14} />}
          >
            Regenerate Plan
          </Button>
        )}
      </div>

      {isLoading && <SkeletonRoadmap />}

      {!isLoading && error && (
        <Card className="p-6 border tone-danger text-center">
          <p className="text-sm mb-3">{error}</p>
          <Button variant="secondary" size="sm" onClick={refetch}>
            Try again
          </Button>
        </Card>
      )}

      {!isLoading && !error && !hasRoadmap && (
        <EmptyRoadmap
          onGenerate={generateRoadmap}
          isGenerating={isGenerating}
          hasInterviews={hasInterviews}
          onStart={() => navigate('/setup')}
        />
      )}

      {!isLoading && !error && hasRoadmap && (
        <div className="space-y-6">
          <RoadmapProgress roadmap={roadmap} />
          <WeakStrongAreas roadmap={roadmap} topics={topics} />
          <WeekPlan
            roadmap={roadmap}
            onTaskComplete={markTaskComplete}
            currentWeek={currentWeek}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <KeyResources resources={roadmap.keyResources} />
            <BehavioralPlan
              plan={roadmap.behavioralPlan}
              mockSchedule={roadmap.mockInterviewSchedule}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Roadmap;
