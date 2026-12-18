import { useNavigate } from 'react-router-dom';
import { RefreshCw, BarChart3, Sparkles } from 'lucide-react';
import useAnalytics from '../hooks/useAnalytics';
import SummaryCards from '../components/analytics/SummaryCards';
import ScoreTrendChart from '../components/analytics/ScoreTrendChart';
import TopicAnalysis from '../components/analytics/TopicAnalysis';
import CompanyBreakdown from '../components/analytics/CompanyBreakdown';
import DifficultyStats from '../components/analytics/DifficultyStats';
import QuestionTypeStats from '../components/analytics/QuestionTypeStats';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Skeleton from '../components/ui/Skeleton';

const SkeletonDashboard = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
    <Skeleton className="h-80" />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Skeleton className="h-64" />
      <Skeleton className="h-64" />
    </div>
  </div>
);

const EmptyState = ({ onStart }) => (
  <Card className="p-12 text-center max-w-lg mx-auto my-8">
    <div className="w-12 h-12 rounded-2xl border tone-accent flex items-center justify-center mx-auto mb-4">
      <BarChart3 size={22} />
    </div>
    <h2 className="text-lg font-bold text-text-primary mb-1.5">Not enough interview data yet</h2>
    <p className="text-sm text-text-muted leading-relaxed mb-6">
      Complete at least 2 interviews to unlock trend charts, topic mastery analysis, and company breakdowns.
    </p>
    <Button onClick={onStart} leftIcon={<Sparkles size={15} />}>
      Start an Interview
    </Button>
  </Card>
);

const Analytics = () => {
  const navigate = useNavigate();
  const { overview, trends, topics, companies, breakdown, isLoading, error, refetch } =
    useAnalytics();

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Performance Analytics
          </h1>
          <p className="text-sm text-text-muted mt-0.5">
            {overview?.totalSessions
              ? `${overview.totalSessions} sessions · ${overview.totalQuestions} questions evaluated`
              : 'Track your interview performance trends and skill progression'}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={refetch}
          disabled={isLoading}
          leftIcon={<RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />}
        >
          Refresh
        </Button>
      </div>

      {isLoading && <SkeletonDashboard />}

      {!isLoading && error && (
        <Card className="p-6 border tone-danger text-center">
          <p className="text-sm mb-3">{error}</p>
          <Button variant="secondary" size="sm" onClick={refetch}>
            Try again
          </Button>
        </Card>
      )}

      {!isLoading && !error && (overview?.totalSessions || 0) < 2 && (
        <EmptyState onStart={() => navigate('/setup')} />
      )}

      {!isLoading && !error && (overview?.totalSessions || 0) >= 2 && (
        <div className="space-y-6">
          <SummaryCards overview={overview} />
          <ScoreTrendChart trends={trends} />
          <TopicAnalysis topics={topics} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CompanyBreakdown companies={companies} />
            <DifficultyStats breakdown={breakdown} />
          </div>

          <QuestionTypeStats overview={overview} />
        </div>
      )}
    </div>
  );
};

export default Analytics;
