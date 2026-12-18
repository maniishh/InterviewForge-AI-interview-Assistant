import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Award,
  Code2,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  Calendar,
  Map,
  BarChart3,
  Clock,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../api/axiosInstance';
import useAuth from '../hooks/useAuth';
import useTheme from '../hooks/useTheme';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';

const StatCard = ({ icon: Icon, label, value, sub, iconClass }) => (
  <Card className="p-5 transition-all duration-150 hover:border-border-strong">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-text-muted">{label}</p>
        <p className="text-2xl sm:text-3xl font-bold font-mono text-text-primary mt-1.5 tracking-tight">
          {value}
        </p>
        {sub && <p className="text-xs text-text-muted mt-1">{sub}</p>}
      </div>
      <div
        className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${iconClass}`}
      >
        <Icon size={18} />
      </div>
    </div>
  </Card>
);

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  return (
    <div className="bg-surface border border-border rounded-xl px-3 py-2 shadow-card-lg text-xs">
      <p className="font-semibold text-text-primary mb-1">
        Session #{label} {point?.company ? `· ${point.company}` : ''}
      </p>
      <p className="text-accent font-mono font-semibold">
        Overall: {Number(payload[0].value).toFixed(1)} / 10
      </p>
    </div>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [roadmap, setRoadmap] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setIsLoading(true);
      setError('');
      try {
        const [analyticsRes, historyRes, roadmapRes] = await Promise.all([
          api.get('/analytics/dashboard?limit=10'),
          api.get('/history?limit=5'),
          api.get('/roadmap/active'),
        ]);
        if (!active) return;
        setAnalytics(analyticsRes.data?.data || null);
        setRecentSessions(historyRes.data?.data?.sessions || []);
        setRoadmap(roadmapRes.data?.data?.roadmap || null);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const overview = analytics?.overview;
  const trends = analytics?.trends || [];
  const topics = analytics?.topics || { strong: [], weak: [] };
  const totalSessions = overview?.totalSessions || 0;
  const accentHex = isDark ? '#6C63FF' : '#635BFF';

  const openSessionFeedback = (session) => {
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

  return (
    <div className="space-y-6 page-enter">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Welcome back, {firstName}
            </h1>
            {user?.email === 'demo@interviewforge.ai' && (
              <Badge variant="success">Viewer Mode</Badge>
            )}
          </div>
          <p className="text-sm text-text-muted mt-1">
            {totalSessions > 0
              ? `You have completed ${totalSessions} mock interview${totalSessions !== 1 ? 's' : ''}. Keep building momentum.`
              : 'Ready to run your first AI mock interview and track your growth.'}
          </p>
        </div>

        <Button
          onClick={() => navigate('/setup')}
          size="lg"
          leftIcon={<Sparkles size={16} />}
        >
          Start New Interview
        </Button>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-72 lg:col-span-2" />
            <Skeleton className="h-72" />
          </div>
        </div>
      ) : error ? (
        <Card className="p-6 border tone-danger text-center">
          <p className="text-sm mb-3">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
            Reload Dashboard
          </Button>
        </Card>
      ) : (
        <>
          {/* 4 Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              icon={CheckCircle2}
              label="Interviews Completed"
              value={totalSessions}
              sub={`${overview?.totalQuestions || 0} questions answered`}
              iconClass="tone-accent"
            />
            <StatCard
              icon={Award}
              label="Average Score"
              value={totalSessions ? `${overview.avgOverallScore}/10` : '—'}
              sub={
                totalSessions
                  ? `Best session: ${overview.bestScore}/10`
                  : 'Complete a session to score'
              }
              iconClass="tone-success"
            />
            <StatCard
              icon={Code2}
              label="Technical Performance"
              value={totalSessions ? `${overview.avgTechnicalScore}/10` : '—'}
              sub="Correctness & problem solving"
              iconClass="tone-accent"
            />
            <StatCard
              icon={MessageSquare}
              label="Communication"
              value={totalSessions ? `${overview.avgCommunicationScore}/10` : '—'}
              sub="Clarity & answer structure"
              iconClass="tone-warning"
            />
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="text-base font-semibold text-text-primary">
                      Performance Overview
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5">
                      Overall score progression across completed interviews
                    </p>
                  </div>
                  <Link
                    to="/analytics"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                  >
                    Full Analytics <ArrowRight size={13} />
                  </Link>
                </div>

                {trends.length >= 2 ? (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="dashScoreFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={accentHex} stopOpacity={0.22} />
                            <stop offset="95%" stopColor={accentHex} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                        <XAxis
                          dataKey="sessionNumber"
                          tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 10]}
                          ticks={[0, 2, 4, 6, 8, 10]}
                          tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="overallScore"
                          stroke={accentHex}
                          strokeWidth={2.5}
                          fill="url(#dashScoreFill)"
                          activeDot={{ r: 5, fill: accentHex, strokeWidth: 0 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="rounded-xl bg-base border border-dashed border-border p-8 text-center">
                    <div className="w-10 h-10 rounded-xl border tone-accent flex items-center justify-center mx-auto mb-3">
                      <BarChart3 size={18} />
                    </div>
                    <p className="text-sm font-semibold text-text-primary">
                      {trends.length === 1
                        ? 'Complete 1 more interview to unlock trend charts'
                        : 'No performance data yet'}
                    </p>
                    <p className="text-xs text-text-muted mt-1 max-w-sm mx-auto">
                      Score trends, topic strengths, and company breakdowns appear once you complete at least 2 sessions.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => navigate('/setup')}
                    >
                      Start Mock Interview
                    </Button>
                  </div>
                )}
              </Card>

              {/* Recent Sessions */}
              <Card className="p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-text-primary">
                      Recent Interview Sessions
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5">
                      Click any session to inspect question-by-question AI feedback
                    </p>
                  </div>
                  {recentSessions.length > 0 && (
                    <Link
                      to="/history"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                    >
                      View all <ArrowRight size={13} />
                    </Link>
                  )}
                </div>

                {recentSessions.length === 0 ? (
                  <div className="rounded-xl bg-base border border-dashed border-border p-8 text-center">
                    <div className="w-10 h-10 rounded-xl bg-elevated text-text-muted flex items-center justify-center mx-auto mb-3">
                      <Clock size={18} />
                    </div>
                    <p className="text-sm font-semibold text-text-primary">No interviews completed yet</p>
                    <p className="text-xs text-text-muted mt-1">
                      Configure your target company and role to begin your first mock interview.
                    </p>
                    <Button size="sm" className="mt-4" onClick={() => navigate('/setup')}>
                      Configure First Interview
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentSessions.map((session) => {
                      const score = session.overallScore || 0;
                      const scoreTone =
                        score >= 7 ? 'tone-success' : score >= 5 ? 'tone-accent' : 'tone-danger';
                      const dateStr = new Date(
                        session.completedAt || session.createdAt
                      ).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      });

                      return (
                        <button
                          key={session._id || session.id}
                          type="button"
                          onClick={() => openSessionFeedback(session)}
                          className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-left hover:bg-elevated/70 -mx-2 px-2 rounded-xl transition-colors group"
                        >
                          <div className="min-w-0 flex-1">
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
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                              <span className="truncate">{session.jobRole}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 flex-shrink-0">
                                <Calendar size={11} />
                                {dateStr}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span
                              className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${scoreTone}`}
                            >
                              {score.toFixed(1)}/10
                            </span>
                            <ChevronRight
                              size={16}
                              className="text-text-subtle group-hover:text-accent transition-colors"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-xl border tone-accent flex items-center justify-center">
                    <Map size={18} />
                  </div>
                  {roadmap && (
                    <Badge variant="accent">{roadmap.progressPct || 0}% Complete</Badge>
                  )}
                </div>

                <h2 className="text-base font-semibold text-text-primary">
                  AI Learning Roadmap
                </h2>

                {roadmap ? (
                  <div className="mt-2 space-y-4">
                    <p className="text-xs font-medium text-text-primary leading-snug">
                      {roadmap.title}
                    </p>
                    <p className="text-xs text-text-muted line-clamp-3 leading-relaxed">
                      {roadmap.summary}
                    </p>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-text-muted">Overall progress</span>
                        <span className="font-mono font-semibold text-accent">
                          {roadmap.progressPct || 0}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
                        <div
                          className="h-full bg-accent rounded-full transition-all duration-500"
                          style={{ width: `${roadmap.progressPct || 0}%` }}
                        />
                      </div>
                    </div>

                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => navigate('/roadmap')}
                      rightIcon={<ArrowRight size={14} />}
                    >
                      Continue Study Plan
                    </Button>
                  </div>
                ) : (
                  <div className="mt-2 space-y-4">
                    <p className="text-xs text-text-muted leading-relaxed">
                      {totalSessions >= 1
                        ? 'Your interview history is ready. Generate a personalized week-by-week AI roadmap targeting your weak areas.'
                        : 'Complete at least 1 mock interview to generate a personalized AI study roadmap.'}
                    </p>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => navigate(totalSessions >= 1 ? '/roadmap' : '/setup')}
                      rightIcon={<ArrowRight size={14} />}
                    >
                      {totalSessions >= 1 ? 'Generate Roadmap' : 'Start Interview First'}
                    </Button>
                  </div>
                )}
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp size={16} className="text-accent" />
                  <h2 className="text-base font-semibold text-text-primary">Topic Snapshot</h2>
                </div>

                {topics.strong?.length > 0 || topics.weak?.length > 0 ? (
                  <div className="space-y-4">
                    {topics.strong?.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--success-text)' }}>
                          Strong Areas
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {topics.strong.slice(0, 4).map((t) => (
                            <Badge key={t.topic} variant="success">
                              {t.topic} · {t.avgScore?.toFixed(1)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {topics.weak?.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--danger-text)' }}>
                          Needs Focus
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {topics.weak.slice(0, 4).map((t) => (
                            <Badge key={t.topic} variant="danger">
                              {t.topic} · {t.avgScore?.toFixed(1)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted leading-relaxed">
                    Topic-level strengths and weak areas will appear here as your answers are evaluated.
                  </p>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
