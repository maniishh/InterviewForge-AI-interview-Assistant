import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Lightbulb,
  Flag,
  ArrowLeft,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import useInterview from '../hooks/useInterview';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ScoreRing from '../components/ui/ScoreRing';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';
import VoiceAnswerInput from '../components/voice/VoiceAnswerInput';

const TYPE_CONFIG = {
  technical: {
    label: 'Technical',
    variant: 'technical',
    hint: 'Focus on correctness, edge cases, and time/space complexity.',
  },
  behavioral: {
    label: 'Behavioral',
    variant: 'behavioral',
    hint: 'Structure with STAR: Situation, Task, Action, and measurable Result.',
  },
  'system-design': {
    label: 'System Design',
    variant: 'system-design',
    hint: 'Clarify requirements and scale constraints, then discuss architecture and trade-offs.',
  },
};

const Interview = () => {
  const navigate = useNavigate();

  const {
    questions,
    currentIndex,
    currentQuestion,
    currentAnswer,
    currentDraft,
    currentEvaluation,
    isLastQuestion,
    answeredCount,
    allAnswered,
    progress,
    isSubmitting,
    isCompleting,
    submitError,
    submitAnswer,
    updateDraftAnswer,
    goToNext,
    goToPrev,
    completeInterview,
    sessionId,
  } = useInterview();

  const [timeSeconds, setTimeSeconds] = useState(0);

  useEffect(() => {
    const saved = sessionStorage.getItem('interviewforge_session');
    if (!sessionId && !saved && questions.length === 0) {
      navigate('/setup');
    }
  }, [sessionId, questions.length, navigate]);

  useEffect(() => {
    const t = setInterval(() => setTimeSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const submitted = !!currentEvaluation;

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const handleAnswer = async (answerText) => {
    await submitAnswer(answerText);
  };

  if (!currentQuestion) return null;

  const typeConfig = TYPE_CONFIG[currentQuestion.type] || TYPE_CONFIG.technical;

  return (
    <div className="min-h-screen bg-base flex flex-col">
      {/* Distraction-free Session Header */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary px-2.5 py-1.5 rounded-lg hover:bg-elevated transition-colors"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Exit</span>
            </Link>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-text-primary">
                Question{' '}
                <span className="font-mono text-accent">{currentIndex + 1}</span>
                <span className="text-text-muted"> / {questions.length}</span>
              </span>
              <Badge variant={typeConfig.variant}>{typeConfig.label}</Badge>
              {currentQuestion.category && (
                <Badge variant="default" className="hidden sm:inline-flex">
                  {currentQuestion.category}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-text-muted font-mono bg-base border border-border px-2.5 py-1 rounded-lg">
              <Clock size={13} className="text-accent" />
              {formatTime(timeSeconds)}
            </div>
            <div className="hidden sm:block text-text-muted">
              <span className="font-mono font-semibold" style={{ color: 'var(--success-text)' }}>
                {answeredCount}
              </span>
              /{questions.length} answered
            </div>
            <ThemeToggle variant="icon" />
          </div>
        </div>

        {/* Thin Progress Line */}
        <div className="h-1 w-full" style={{ background: 'var(--track-bg)' }}>
          <div
            className="h-full bg-accent transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {/* Main Interview Workspace */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Card className="p-6 sm:p-8 animate-slide-up">
          <div className="flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-xl border tone-accent flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="font-mono font-bold text-xs">Q{currentIndex + 1}</span>
            </div>
            <div className="flex-1">
              <h1 className="text-lg sm:text-xl font-semibold text-text-primary leading-relaxed">
                {currentQuestion.text}
              </h1>
            </div>
          </div>

          <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-base border border-border flex items-start gap-2.5">
            <Lightbulb size={15} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--warning)' }} />
            <p className="text-xs text-text-muted leading-relaxed">{typeConfig.hint}</p>
          </div>
        </Card>

        <Card className="p-6 animate-slide-up space-y-4">
          <VoiceAnswerInput
            onAnswer={handleAnswer}
            onDraftChange={updateDraftAnswer}
            isSubmitting={isSubmitting}
            questionIndex={currentIndex}
            disabled={submitted}
            initialAnswer={currentAnswer || currentDraft}
          />

          {submitError && !submitted && (
            <div
              role="alert"
              className="p-4 rounded-xl border tone-danger flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold">Evaluation failed — your answer was preserved</p>
                  <p className="text-xs opacity-90 mt-0.5">{submitError}</p>
                </div>
              </div>

              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => handleAnswer(currentDraft)}
                disabled={isSubmitting || !currentDraft?.trim()}
                leftIcon={<RotateCcw size={13} />}
              >
                Retry
              </Button>
            </div>
          )}
        </Card>

        {currentEvaluation && (
          <Card className="p-6 sm:p-7 animate-slide-up" style={{ borderColor: 'var(--success-border)' }} elevated>
            <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg border tone-success flex items-center justify-center">
                  <Sparkles size={14} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-text-primary">AI Evaluation</h2>
                  <p className="text-xs text-text-muted">Instant multi-dimension analysis</p>
                </div>
              </div>
              <Badge variant="success">Evaluated</Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 mb-6 border-b border-border">
              <ScoreRing score={currentEvaluation.technicalScore || 0} size={86} label="Technical" />
              <ScoreRing score={currentEvaluation.communicationScore || 0} size={86} label="Communication" />
              <ScoreRing score={currentEvaluation.depthScore || 0} size={86} label="Depth" />
              <ScoreRing score={currentEvaluation.overallScore || 0} size={86} label="Overall" />
            </div>

            <div className="space-y-4">
              {[
                {
                  icon: AlertCircle,
                  label: 'Feedback',
                  cls: 'tone-accent',
                  text: currentEvaluation.feedback,
                },
                {
                  icon: CheckCircle2,
                  label: 'Strengths',
                  cls: 'tone-success',
                  text: currentEvaluation.strengths,
                },
                {
                  icon: Lightbulb,
                  label: 'Improvements',
                  cls: 'tone-warning',
                  text: currentEvaluation.improvements,
                },
              ].map(
                ({ icon: Icon, label, cls, text }) =>
                  text && (
                    <div key={label} className="flex items-start gap-3">
                      <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 mt-0.5 ${cls}`}>
                        <Icon size={14} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary mb-0.5">{label}</p>
                        <p className="text-sm text-text-muted leading-relaxed">{text}</p>
                      </div>
                    </div>
                  )
              )}

              {currentEvaluation.suggestedAnswer && (
                <div className="mt-2 p-4 rounded-xl bg-base border border-border">
                  <p className="text-xs font-semibold text-text-primary mb-1.5">
                    Ideal Answer Outline
                  </p>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {currentEvaluation.suggestedAnswer}
                  </p>
                </div>
              )}
            </div>
          </Card>
        )}

        <div className="flex items-center justify-between gap-4 pt-2 pb-8">
          <Button
            variant="secondary"
            onClick={goToPrev}
            disabled={currentIndex === 0}
            leftIcon={<ChevronLeft size={16} />}
          >
            Previous
          </Button>

          <div className="flex items-center gap-1.5">
            {questions.map((_, i) => (
              <div
                key={i}
                className="h-2 rounded-full transition-all duration-300"
                style={{
                  width: i === currentIndex ? '20px' : '8px',
                  background:
                    i === currentIndex
                      ? 'var(--accent)'
                      : i < answeredCount
                      ? 'var(--success)'
                      : 'var(--border-strong)',
                }}
              />
            ))}
          </div>

          {isLastQuestion ? (
            allAnswered ? (
              <Button
                onClick={completeInterview}
                isLoading={isCompleting}
                loadingText="Completing..."
                leftIcon={<Flag size={15} />}
              >
                Finish Interview
              </Button>
            ) : (
              <Button variant="secondary" disabled>
                Answer all questions first
              </Button>
            )
          ) : (
            <Button
              onClick={goToNext}
              disabled={!submitted}
              rightIcon={<ChevronRight size={16} />}
            >
              Next Question
            </Button>
          )}
        </div>
      </main>
    </div>
  );
};

export default Interview;
