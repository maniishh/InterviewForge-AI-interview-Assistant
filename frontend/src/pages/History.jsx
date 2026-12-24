import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Trophy,
  BarChart3,
  Zap,
  Search,
  Calendar,
  ArrowUpDown,
  ChevronRight,
  Sparkles,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadInterviewReportPdf } from '../utils/pdfReportGenerator';
import api from '../api/axiosInstance';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';

const StatCard = ({ icon: Icon, label, value, sub, iconClass }) => (
  <Card className="p-5 flex items-start justify-between gap-3">
    <div>
      <p className="text-xs font-medium text-text-muted">{label}</p>
      <p className="text-2xl font-bold font-mono text-text-primary mt-1">{value}</p>
      {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
    </div>
    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 ${iconClass}`}>
      <Icon size={17} />
    </div>
  </Card>
);

const History = () => {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      try {
        const { data } = await api.get('/history');
        setSessions(data.data.sessions || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const filtered = useMemo(() => {
    const list = sessions.filter((s) => {
      const matchSearch =
        s.company.toLowerCase().includes(search.toLowerCase()) ||
        s.jobRole.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === 'all' || s.difficulty === filter;
      return matchSearch && matchFilter;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'highest') return (b.overallScore || 0) - (a.overallScore || 0);
      if (sortBy === 'lowest') return (a.overallScore || 0) - (b.overallScore || 0);
      const da = new Date(a.completedAt || a.createdAt).getTime();
      const db = new Date(b.completedAt || b.createdAt).getTime();
      return sortBy === 'oldest' ? da - db : db - da;
    });
  }, [sessions, search, filter, sortBy]);

  const totalSessions = sessions.length;
  const avgScore = sessions.length
    ? (sessions.reduce((s, x) => s + (x.overallScore || 0), 0) / sessions.length).toFixed(1)
    : '—';
  const bestScore = sessions.length
    ? Math.max(...sessions.map((s) => s.overallScore || 0)).toFixed(1)
    : '—';

  const openSession = (session) => {
    navigate('/feedback', {
      state: {
        result: {
          session,
          overallScore: session.overallScore,
          avgTechnicalScore: session.avgTechnicalScore,
          avgCommunicationScore: session.avgCommunicationScore,
          avgDepthScore: session.avgDepthScore,
          performance: session.performance,
          durationMinutes: session.durationMinutes ?? session.storedDurationMinutes,
          totalQuestions: session.questions?.length,
          answeredQuestions: session.answers?.length,
        },
      },
    });
  };

  const handleDownloadReport = (e, session) => {
    e.stopPropagation();
    try {
      downloadInterviewReportPdf({ session });
      toast.success('Interview report PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to generate PDF report');
    }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Interview History
          </h1>
          <p className="text-sm text-text-muted mt-0.5">
            Review past mock interviews, scores, and detailed AI feedback
          </p>
        </div>

        <Button onClick={() => navigate('/setup')} leftIcon={<Sparkles size={15} />}>
          New Interview
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={BarChart3}
          label="Total Sessions"
          value={totalSessions}
          sub="Completed interviews"
          iconClass="tone-accent"
        />
        <StatCard
          icon={Trophy}
          label="Average Score"
          value={avgScore === '—' ? '—' : `${avgScore}/10`}
          sub="Across all sessions"
          iconClass="tone-success"
        />
        <StatCard
          icon={Zap}
          label="Personal Best"
          value={bestScore === '—' ? '—' : `${bestScore}/10`}
          sub="Highest overall score"
          iconClass="tone-warning"
        />
      </div>

      <Card className="p-3.5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle" />
          <input
            className="input-base pl-10"
            placeholder="Search by company or job role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-base border border-border rounded-xl p-1 gap-1">
            {['all', 'easy', 'medium', 'hard'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                  filter === f
                    ? 'bg-surface text-accent shadow-sm font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown size={13} className="absolute left-3 text-text-muted pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort interviews"
              className="bg-surface border border-border rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-text-primary outline-none focus:border-accent"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest score</option>
              <option value="lowest">Lowest score</option>
            </select>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : error ? (
        <Card className="p-8 text-center border tone-danger">
          <p className="text-sm mb-3">{error}</p>
          <Button onClick={() => window.location.reload()} variant="secondary" size="sm">
            Try again
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-12 h-12 rounded-2xl border tone-accent flex items-center justify-center mx-auto mb-4">
            <Clock size={20} />
          </div>
          <h3 className="text-base font-semibold text-text-primary mb-1">
            {sessions.length === 0 ? 'No interviews completed yet' : 'No matching interviews'}
          </h3>
          <p className="text-sm text-text-muted mb-6">
            {sessions.length === 0
              ? 'Complete your first mock interview to start building your performance history.'
              : 'Try adjusting your search query or difficulty filter.'}
          </p>
          {sessions.length === 0 && (
            <Button onClick={() => navigate('/setup')} leftIcon={<Sparkles size={15} />}>
              Start Your First Interview
            </Button>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-base/70 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  <th className="py-3 px-5">Company & Role</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4">Questions</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((session) => {
                  const score = session.overallScore || 0;
                  const scoreCls =
                    score >= 7 ? 'tone-success' : score >= 5 ? 'tone-accent' : 'tone-danger';
                  const dateStr = new Date(
                    session.completedAt || session.createdAt
                  ).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <tr
                      key={session._id || session.id}
                      onClick={() => openSession(session)}
                      className="hover:bg-elevated/60 cursor-pointer transition-colors group"
                    >
                      <td className="py-4 px-5">
                        <p className="text-sm font-semibold text-text-primary">{session.company}</p>
                        <p className="text-xs text-text-muted">{session.jobRole}</p>
                      </td>
                      <td className="py-4 px-4 text-xs text-text-muted whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar size={12} /> {dateStr}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={
                              session.difficulty === 'hard'
                                ? 'warning'
                                : session.difficulty === 'medium'
                                ? 'accent'
                                : 'success'
                            }
                          >
                            {session.difficulty}
                          </Badge>
                          {session.mode === 'adaptive' && (
                            <Badge variant="accent">Adaptive</Badge>
                          )}
                          {session.codeSubmissions?.length > 0 && (
                            <Badge variant="accent">Coding</Badge>
                          )}
                          {session.liveVoice && (
                            <Badge variant="accent">Live Voice</Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs font-mono text-text-muted">
                        {session.questions?.length || 0}
                        {session.followUps?.length > 0 && (
                          <span className="ml-1.5 text-[11px] text-accent">
                            (+{session.followUps.length} follow-up{session.followUps.length !== 1 ? 's' : ''})
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${scoreCls}`}>
                          {score.toFixed(1)}/10
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={(e) => handleDownloadReport(e, session)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-base text-xs font-medium text-text-primary hover:border-accent hover:text-accent transition-colors"
                          >
                            <Download size={12} /> Download report
                          </button>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent group-hover:translate-x-0.5 transition-transform">
                            View details <ChevronRight size={14} />
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-border">
            {filtered.map((session) => {
              const score = session.overallScore || 0;
              const dateStr = new Date(
                session.completedAt || session.createdAt
              ).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={session._id || session.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-elevated/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openSession(session)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-text-primary truncate">
                        {session.company}
                      </span>
                      <Badge
                        variant={
                          session.difficulty === 'hard'
                            ? 'warning'
                            : session.difficulty === 'medium'
                            ? 'accent'
                            : 'success'
                        }
                      >
                        {session.difficulty}
                      </Badge>
                      {session.mode === 'adaptive' && (
                        <Badge variant="accent">Adaptive</Badge>
                      )}
                      {session.codeSubmissions?.length > 0 && (
                        <Badge variant="accent">Coding</Badge>
                      )}
                      {session.liveVoice && (
                        <Badge variant="accent">Live Voice</Badge>
                      )}
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 truncate">{session.jobRole}</p>
                    <p className="text-[11px] text-text-subtle mt-1">{dateStr}</p>
                  </button>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleDownloadReport(e, session)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-base text-[11px] font-medium text-text-primary hover:border-accent hover:text-accent transition-colors"
                      aria-label={`Download report for ${session.company}`}
                    >
                      <Download size={12} /> Download report
                    </button>
                    <button
                      type="button"
                      onClick={() => openSession(session)}
                      className="inline-flex items-center gap-1"
                      aria-label={`View details for ${session.company}`}
                    >
                      <span className="font-mono font-bold text-sm text-accent">
                        {score.toFixed(1)}
                      </span>
                      <ChevronRight size={15} className="text-text-subtle" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};

export default History;
