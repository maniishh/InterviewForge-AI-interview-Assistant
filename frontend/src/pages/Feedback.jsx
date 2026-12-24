import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Trophy,
  RotateCcw,
  History,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lightbulb,
  AlertCircle,
  Map,
  ArrowRight,
  Clock,
  Layers,
  CornerDownRight,
  TrendingUp,
  Code2,
  Download,
  Gauge,
  MessageSquareWarning,
  PauseCircle,
  Radio,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadInterviewReportPdf } from '../utils/pdfReportGenerator';
import ScoreRing from '../components/ui/ScoreRing';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';

const PERFORMANCE_CONFIG = {
  Outstanding: { variant: 'success' },
  Strong: { variant: 'accent' },
  Developing: { variant: 'warning' },
  'Needs Work': { variant: 'danger' },
  Beginning: { variant: 'danger' },
};

const derivePerformanceLabel = (score = 0) => {
  if (score >= 9) return 'Outstanding';
  if (score >= 7) return 'Strong';
  if (score >= 5) return 'Developing';
  if (score >= 3) return 'Needs Work';
  return 'Beginning';
};

const formatDurationSeconds = (seconds) => {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return null;
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}m ${secs}s`;
};

const VoiceDeliveryBar = ({ metrics }) => {
  if (!metrics) return null;
  return (
    <div className="grid grid-cols-3 gap-2.5 mt-2.5">
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <Gauge size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Words / Min</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.wordsPerMinute ?? 0} WPM
          </p>
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <MessageSquareWarning size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Filler Words</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.fillerWordCount ?? 0}
          </p>
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <PauseCircle size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Long Pauses</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.longPauses ?? 0}
          </p>
        </div>
      </div>
    </div>
  );
};

const FeedbackDetails = ({ evaluation }) => (
  <>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface border border-border rounded-xl p-4">
      <ScoreRing score={evaluation.technicalScore || 0} size={76} label="Technical" />
      <ScoreRing score={evaluation.communicationScore || 0} size={76} label="Communication" />
      <ScoreRing score={evaluation.depthScore || 0} size={76} label="Depth" />
      <ScoreRing score={evaluation.overallScore || 0} size={76} label="Overall" />
    </div>

    <div className="space-y-3">
      {[
        {
          icon: AlertCircle,
          label: 'Feedback',
          cls: 'tone-accent',
          text: evaluation.feedback,
        },
        {
          icon: CheckCircle2,
          label: 'Strengths',
          cls: 'tone-success',
          text: evaluation.strengths,
        },
        {
          icon: Lightbulb,
          label: 'Areas for Improvement',
          cls: 'tone-warning',
          text: evaluation.improvements,
        },
      ].map(
        ({ icon: Icon, label, cls, text }) =>
          text && (
            <div key={label} className="flex items-start gap-3">
              <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 mt-0.5 ${cls}`}>
                <Icon size={14} />
              </div>
              <div>
                <p className="text-xs font-semibold text-text-primary">{label}</p>
                <p className="text-sm text-text-muted leading-relaxed mt-0.5">{text}</p>
              </div>
            </div>
          )
      )}

      {evaluation.suggestedAnswer && (
        <div className="p-4 rounded-xl bg-surface border border-border">
          <p className="text-xs font-semibold text-text-primary mb-1">
            AI Suggested Answer Outline
          </p>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {evaluation.suggestedAnswer}
          </p>
        </div>
      )}
    </div>
  </>
);

const QuestionAccordion = ({ question, answer, evaluation, followUp, codeSubmission, index }) => {
  const [open, setOpen] = useState(index === 0);

  const score = evaluation?.overallScore;
  const scoreBadge =
    score >= 7 ? 'tone-success' : score >= 5 ? 'tone-accent' : 'tone-danger';
  const timeFormatted = formatDurationSeconds(answer?.timeTakenSeconds);

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-elevated/60 transition-colors"
      >
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-xl border tone-accent flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-xs font-bold">Q{index + 1}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-primary truncate">
              {question.codingMeta?.title || question.text}
            </p>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <Badge variant={question.type}>{question.type}</Badge>
              {codeSubmission && (
                <>
                  <Badge variant="accent">
                    <Code2 size={11} /> {codeSubmission.language}
                  </Badge>
                  <Badge
                    variant={
                      codeSubmission.testsPassed === codeSubmission.testsTotal
                        ? 'success'
                        : 'warning'
                    }
                  >
                    {codeSubmission.testsPassed}/{codeSubmission.testsTotal} tests
                  </Badge>
                </>
              )}
              {question.difficulty && (
                <Badge
                  variant={
                    question.difficulty === 'hard'
                      ? 'warning'
                      : question.difficulty === 'medium'
                      ? 'accent'
                      : 'success'
                  }
                  className="capitalize"
                >
                  {question.difficulty}
                </Badge>
              )}
              {question.category && (
                <span className="text-xs text-text-muted">{question.category}</span>
              )}
              {followUp && (
                <Badge variant="accent">
                  <CornerDownRight size={11} /> Follow-up
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 ml-4 flex-shrink-0">
          {timeFormatted && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-base border border-border font-mono text-xs text-text-muted">
              <Clock size={12} className="text-accent" />
              {timeFormatted}
            </span>
          )}
          {evaluation && (
            <span className={`px-2.5 py-1 rounded-lg border font-mono font-bold text-xs ${scoreBadge}`}>
              {evaluation.overallScore?.toFixed(1)}/10
            </span>
          )}
          {open ? (
            <ChevronUp size={16} className="text-text-muted" />
          ) : (
            <ChevronDown size={16} className="text-text-muted" />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-border bg-base/70 p-5 space-y-5 animate-fade-in">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                Your Answer
              </p>
              {timeFormatted && (
                <span className="inline-flex items-center gap-1 text-xs font-mono text-text-muted">
                  <Clock size={12} className="text-accent" />
                  Time spent: <strong className="text-text-primary">{timeFormatted}</strong>
                </span>
              )}
            </div>
            {codeSubmission ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono uppercase text-accent font-semibold">
                    {codeSubmission.language}
                  </span>
                  <span className="font-mono text-text-muted">
                    Judge0 Tests: <strong className="text-text-primary">{codeSubmission.testsPassed}/{codeSubmission.testsTotal}</strong> passed
                  </span>
                </div>
                <pre className="text-xs font-mono text-text-primary leading-relaxed bg-surface rounded-xl px-4 py-3 border border-border overflow-x-auto whitespace-pre">
                  {codeSubmission.code}
                </pre>
              </div>
            ) : (
              <>
                <div className="text-sm text-text-primary leading-relaxed bg-surface rounded-xl px-4 py-3 border border-border">
                  {answer?.text || <span className="text-text-muted italic">No answer provided</span>}
                </div>
                {answer?.inputMode === 'voice' && answer?.voiceMetrics && (
                  <VoiceDeliveryBar metrics={answer.voiceMetrics} />
                )}
              </>
            )}
          </div>

          {evaluation && <FeedbackDetails evaluation={evaluation} />}

          {/* Follow-up Question & Evaluation nested under the original question */}
          {followUp && (
            <div className="pl-4 border-l-2 border-accent/40 pt-2 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <CornerDownRight size={14} className="text-accent" />
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">
                    Follow-Up Question
                  </span>
                </div>
                {followUp.evaluation && (
                  <span
                    className={`px-2 py-0.5 rounded-md border font-mono font-bold text-xs ${
                      followUp.evaluation.overallScore >= 7
                        ? 'tone-success'
                        : followUp.evaluation.overallScore >= 5
                        ? 'tone-accent'
                        : 'tone-danger'
                    }`}
                  >
                    {followUp.evaluation.overallScore?.toFixed(1)}/10
                  </span>
                )}
              </div>

              <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
                <p className="text-sm font-semibold text-text-primary">
                  {followUp.questionText}
                </p>
                <div>
                  <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                    Your Follow-Up Answer
                  </p>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {followUp.answerText || (
                      <span className="italic">No follow-up answer provided</span>
                    )}
                  </p>
                  {followUp.inputMode === 'voice' && followUp.voiceMetrics && (
                    <VoiceDeliveryBar metrics={followUp.voiceMetrics} />
                  )}
                </div>
              </div>

              {followUp.evaluation && <FeedbackDetails evaluation={followUp.evaluation} />}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

const Feedback = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const result = location.state?.result;

  if (!result) {
    return (
      <Card className="p-12 text-center max-w-lg mx-auto my-12">
        <p className="text-base font-semibold text-text-primary mb-1">No feedback session selected</p>
        <p className="text-sm text-text-muted mb-6">
          Open a completed interview from History or start a new mock interview.
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate('/history')}>
            View History
          </Button>
          <Button onClick={() => navigate('/setup')}>Start New Interview</Button>
        </div>
      </Card>
    );
  }

  const {
    session,
    overallScore = 0,
    avgTechnicalScore = 0,
    avgCommunicationScore = 0,
    avgDepthScore = 0,
    performance,
    durationMinutes,
    totalQuestions,
    answeredQuestions,
  } = result;

  const label = performance?.label || derivePerformanceLabel(overallScore);
  const perfConfig = PERFORMANCE_CONFIG[label] || PERFORMANCE_CONFIG.Developing;
  const resolvedDuration = durationMinutes ?? session?.storedDurationMinutes;
  const evaluations = session?.evaluations || [];
  const followUps = session?.followUps || [];
  const codeSubmissions = session?.codeSubmissions || [];
  const liveTranscript = session?.liveTranscript || [];

  const keyStrengths = evaluations.map((e) => e.strengths).filter(Boolean);
  const keyImprovements = evaluations.map((e) => e.improvements).filter(Boolean);

  const handleDownloadReport = () => {
    try {
      downloadInterviewReportPdf(result);
      toast.success('Interview report PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to generate PDF report');
    }
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary">Interview Feedback Report</h1>
          <p className="text-xs text-text-muted">
            Complete breakdown of your scores, answers, and actionable improvements
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Download size={14} />}
          onClick={handleDownloadReport}
        >
          Download report
        </Button>
      </div>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge variant={perfConfig.variant}>
                <Trophy size={12} /> {label}
              </Badge>
              {session?.difficulty && (
                <Badge variant="default" className="capitalize">
                  {session.difficulty}
                </Badge>
              )}
              {session?.mode === 'adaptive' && (
                <Badge variant="accent">
                  <TrendingUp size={11} /> Adaptive
                </Badge>
              )}
              {codeSubmissions.length > 0 && (
                <Badge variant="accent">
                  <Code2 size={11} /> Coding Round
                </Badge>
              )}
              {session?.liveVoice && (
                <Badge variant="accent">
                  <Radio size={11} /> Live Voice
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              {session?.company} · {session?.jobRole}
            </h1>

            <div className="flex items-center gap-4 text-xs text-text-muted flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <Layers size={13} className="text-accent" />
                <strong className="font-mono text-text-primary">{answeredQuestions ?? 0}</strong>/
                {totalQuestions ?? session?.questions?.length ?? 0} questions answered
              </span>
              {followUps.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <CornerDownRight size={13} className="text-accent" />
                  <strong className="font-mono text-text-primary">{followUps.length}</strong>{' '}
                  follow-up{followUps.length !== 1 ? 's' : ''}
                </span>
              )}
              {resolvedDuration != null && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} className="text-accent" />
                  <strong className="font-mono text-text-primary">{resolvedDuration}</strong> minutes
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-5 sm:gap-7 flex-wrap justify-start lg:justify-end">
            <ScoreRing score={overallScore} size={116} strokeWidth={10} label="Overall" showLabel />
            <div className="grid grid-cols-3 gap-4 border-l border-border pl-5">
              <ScoreRing score={avgTechnicalScore} size={78} strokeWidth={7} label="Technical" />
              <ScoreRing score={avgCommunicationScore} size={78} strokeWidth={7} label="Clarity" />
              <ScoreRing score={avgDepthScore} size={78} strokeWidth={7} label="Depth" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-7 pt-6 border-t border-border">
          {[
            {
              label: 'Technical Accuracy',
              score: avgTechnicalScore,
              desc: 'Correctness & algorithmic reasoning',
            },
            {
              label: 'Communication',
              score: avgCommunicationScore,
              desc: 'Clarity, structure & pacing',
            },
            {
              label: 'Depth of Knowledge',
              score: avgDepthScore,
              desc: 'Edge cases & system trade-offs',
            },
          ].map(({ label: dimLabel, score, desc }) => {
            const pct = Math.round(((score || 0) / 10) * 100);
            const barColor =
              score >= 7 ? 'var(--success)' : score >= 5 ? 'var(--accent)' : 'var(--danger)';
            return (
              <div key={dimLabel} className="p-4 rounded-xl bg-base border border-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-text-primary">{dimLabel}</span>
                  <span className="text-sm font-mono font-bold" style={{ color: barColor }}>
                    {(score || 0).toFixed(1)}/10
                  </span>
                </div>
                <p className="text-[11px] text-text-muted mb-2.5">{desc}</p>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--track-bg)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {session?.mode === 'adaptive' && session?.difficultyHistory?.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg border tone-accent flex items-center justify-center">
              <TrendingUp size={15} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Adaptive Difficulty Progression
              </h2>
              <p className="text-xs text-text-muted">
                Started at <span className="capitalize font-medium text-text-primary">{session.difficulty}</span>
                {session.currentDifficulty && (
                  <>
                    {' · '}Ended at{' '}
                    <span className="capitalize font-medium text-text-primary">
                      {session.currentDifficulty}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {session.difficultyHistory.map((item, idx) => (
              <div
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-base border border-border text-xs text-text-muted"
              >
                <span className="font-mono font-semibold text-text-primary">
                  Q{(item.questionIndex ?? idx) + 1}:
                </span>{' '}
                <span className="capitalize">{item.from}</span> →{' '}
                <span className="capitalize font-semibold text-accent">{item.to}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(keyStrengths.length > 0 || keyImprovements.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg border tone-success flex items-center justify-center">
                <CheckCircle2 size={15} />
              </div>
              <h2 className="text-sm font-semibold text-text-primary">Key Strengths</h2>
            </div>
            <ul className="space-y-2">
              {keyStrengths.slice(0, 3).map((item, idx) => (
                <li key={idx} className="text-xs text-text-muted leading-relaxed flex items-start gap-2">
                  <span className="font-bold mt-0.5" style={{ color: 'var(--success)' }}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg border tone-warning flex items-center justify-center">
                <Lightbulb size={15} />
              </div>
              <h2 className="text-sm font-semibold text-text-primary">Areas for Improvement</h2>
            </div>
            <ul className="space-y-2">
              {keyImprovements.slice(0, 3).map((item, idx) => (
                <li key={idx} className="text-xs text-text-muted leading-relaxed flex items-start gap-2">
                  <span className="font-bold mt-0.5" style={{ color: 'var(--warning)' }}>•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <div>
        <h2 className="text-base font-semibold text-text-primary mb-3">
          Question-by-Question Feedback
        </h2>
        <div className="space-y-3">
          {(session?.questions || []).map((q, i) => (
            <QuestionAccordion
              key={i}
              index={i}
              question={q}
              answer={session?.answers?.find((a) => a.questionIndex === i)}
              evaluation={session?.evaluations?.find((e) => e.questionIndex === i)}
              followUp={followUps.find((f) => f.questionIndex === i)}
              codeSubmission={codeSubmissions.find((c) => c.questionIndex === i)}
            />
          ))}
        </div>
      </div>

      {liveTranscript.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg border tone-accent flex items-center justify-center">
                <Radio size={14} />
              </div>
              <h2 className="text-sm font-semibold text-text-primary">
                Live Voice Conversation Transcript
              </h2>
            </div>
            <span className="text-xs font-mono text-text-muted">
              {liveTranscript.length} turn{liveTranscript.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="bg-base border border-border rounded-xl p-4 max-h-72 overflow-y-auto space-y-2.5">
            {liveTranscript.map((turn, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-xs leading-relaxed ${
                  turn.speaker === 'ai'
                    ? 'bg-surface border border-border text-text-primary'
                    : 'bg-accent-subtle border border-accent/30 text-text-primary ml-4 sm:ml-8'
                }`}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-accent mb-0.5">
                  {turn.speaker === 'ai' ? 'AI Interviewer' : 'You'}
                </span>
                {turn.text}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border tone-accent">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Recommended Next Steps
          </p>
          <p className="text-sm font-semibold text-text-primary mt-0.5">
            Turn this feedback into a personalized study plan or run another loop.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download size={14} />}
            onClick={handleDownloadReport}
          >
            Download report
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<History size={14} />}
            onClick={() => navigate('/history')}
          >
            History
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Map size={14} />}
            onClick={() => navigate('/roadmap')}
          >
            AI Roadmap
          </Button>
          <Button
            size="sm"
            leftIcon={<RotateCcw size={14} />}
            rightIcon={<ArrowRight size={14} />}
            onClick={() => navigate('/setup')}
          >
            New Interview
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Feedback;
