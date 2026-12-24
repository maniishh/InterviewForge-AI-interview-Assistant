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
  CornerDownRight,
  TrendingUp,
  TrendingDown,
  Timer,
  Code2,
  Radio,
} from 'lucide-react';
import useInterview from '../hooks/useInterview';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ScoreRing from '../components/ui/ScoreRing';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';
import VoiceAnswerInput from '../components/voice/VoiceAnswerInput';
import LiveVoiceWorkspace from '../components/voice/LiveVoiceWorkspace';
import CodingWorkspace from '../components/coding/CodingWorkspace';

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

const DIFFICULTY_VARIANT = {
  easy: 'success',
  medium: 'accent',
  hard: 'warning',
};

const EvaluationCard = ({ title, subtitle, evaluation, badgeText = 'Evaluated' }) => (
  <Card className="p-6 sm:p-7 animate-slide-up" style={{ borderColor: 'var(--success-border)' }} elevated>
    <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-border">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg border tone-success flex items-center justify-center">
          <Sparkles size={14} />
        </div>
        <div>
          <h2 className="text-sm font-bold text-text-primary">{title}</h2>
          <p className="text-xs text-text-muted">{subtitle}</p>
        </div>
      </div>
      <Badge variant="success">{badgeText}</Badge>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 mb-6 border-b border-border">
      <ScoreRing score={evaluation.technicalScore || 0} size={86} label="Technical" />
      <ScoreRing score={evaluation.communicationScore || 0} size={86} label="Communication" />
      <ScoreRing score={evaluation.depthScore || 0} size={86} label="Depth" />
      <ScoreRing score={evaluation.overallScore || 0} size={86} label="Overall" />
    </div>

    <div className="space-y-4">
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
          label: 'Improvements',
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
                <p className="text-xs font-semibold text-text-primary mb-0.5">{label}</p>
                <p className="text-sm text-text-muted leading-relaxed">{text}</p>
              </div>
            </div>
          )
      )}

      {evaluation.suggestedAnswer && (
        <div className="mt-2 p-4 rounded-xl bg-base border border-border">
          <p className="text-xs font-semibold text-text-primary mb-1.5">
            Ideal Answer Outline
          </p>
          <p className="text-sm text-text-muted leading-relaxed">
            {evaluation.suggestedAnswer}
          </p>
        </div>
      )}
    </div>
  </Card>
);

const Interview = () => {
  const navigate = useNavigate();

  const {
    mode,
    liveVoice,
    liveFallbackNotice,
    totalQuestions,
    currentDifficulty,
    currentDifficultyChange,
    needsNextQuestion,
    questions,
    currentIndex,
    currentQuestion,
    currentAnswer,
    currentAnswerMetrics,
    currentDraft,
    currentEvaluation,
    currentFollowUp,
    currentFollowUpDraft,
    hasPendingFollowUp,
    pendingFollowUpCount,
    currentCodeDraft,
    currentCodeResult,
    currentCodeSubmission,
    isLastQuestion,
    answeredCount,
    allAnswered,
    progress,
    isSubmitting,
    isSubmittingFollowUp,
    isRunningCode,
    isSubmittingCode,
    isGeneratingNext,
    isCompleting,
    submitError,
    followUpError,
    nextQuestionError,
    codeError,
    submitAnswer,
    submitFollowUp,
    runCode,
    submitCode,
    generateNextQuestion,
    updateDraftAnswer,
    updateFollowUpDraft,
    updateCodeDraft,
    goToNext,
    goToPrev,
    fallBackToTextMode,
    finishLiveVoiceResult,
    completeInterview,
    startedAt,
    questionElapsed,
    questionActiveSince,
    questionTimes,
    sessionId,
  } = useInterview();

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const saved = sessionStorage.getItem('interviewforge_session');
    if (!sessionId && !saved && questions.length === 0) {
      navigate('/setup');
    }
  }, [sessionId, questions.length, navigate]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const submitted = !!currentEvaluation;
  const followUpSubmitted = Boolean(currentFollowUp?.evaluation);
  const totalSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const currentQuestionSeconds =
    questionTimes[currentIndex] != null
      ? questionTimes[currentIndex]
      : Math.max(
          0,
          Math.floor(
            (questionElapsed[currentIndex] || 0) +
              (questionActiveSince[currentIndex]
                ? Math.max(0, (now - questionActiveSince[currentIndex]) / 1000)
                : 0)
          )
        );

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const handleAnswer = async (answerText, meta) => {
    await submitAnswer(answerText, meta);
  };

  const handleFollowUpAnswer = async (answerText, meta) => {
    await submitFollowUp(answerText, meta);
  };

  if (!currentQuestion) return null;

  const typeConfig = TYPE_CONFIG[currentQuestion.type] || TYPE_CONFIG.technical;
  const totalCount = totalQuestions || questions.length;
  const activeDifficulty = currentQuestion.difficulty || currentDifficulty;
  const isStepUp =
    currentDifficultyChange &&
    ((currentDifficultyChange.from === 'easy' && currentDifficultyChange.to !== 'easy') ||
      (currentDifficultyChange.from === 'medium' && currentDifficultyChange.to === 'hard'));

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
                <span className="text-text-muted"> / {totalCount}</span>
              </span>
              <Badge variant={typeConfig.variant}>{typeConfig.label}</Badge>
              {liveVoice && (
                <Badge variant="accent">
                  <Radio size={11} /> Live Voice
                </Badge>
              )}
              {currentQuestion.isCodingQuestion && (
                <Badge variant="accent">
                  <Code2 size={11} /> Coding
                </Badge>
              )}
              {mode === 'adaptive' && (
                <>
                  <Badge variant={DIFFICULTY_VARIANT[activeDifficulty] || 'accent'} className="capitalize">
                    {activeDifficulty}
                  </Badge>
                  <Badge variant="accent" className="hidden sm:inline-flex">
                    Adaptive
                  </Badge>
                </>
              )}
              {currentQuestion.category && (
                <Badge variant="default" className="hidden sm:inline-flex">
                  {currentQuestion.category}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <div
              title="Time spent on current question (persists across reloads)"
              className="flex items-center gap-1.5 text-text-primary font-mono bg-base border border-border px-2.5 py-1 rounded-lg"
            >
              <Timer size={13} className="text-accent" />
              Q{currentIndex + 1}: {formatTime(currentQuestionSeconds)}
            </div>
            <div
              title="Total interview elapsed time"
              className="hidden sm:flex items-center gap-1.5 text-text-muted font-mono bg-base border border-border px-2.5 py-1 rounded-lg"
            >
              <Clock size={13} className="text-accent" />
              {formatTime(totalSeconds)}
            </div>
            <div className="hidden md:block text-text-muted">
              <span className="font-mono font-semibold" style={{ color: 'var(--success-text)' }}>
                {answeredCount}
              </span>
              /{totalCount} answered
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
      <main className={`flex-1 ${currentQuestion.isCodingQuestion ? 'max-w-5xl' : 'max-w-4xl'} w-full mx-auto px-4 sm:px-6 py-8 space-y-6`}>
        {liveFallbackNotice && !liveVoice && (
          <div
            role="status"
            className="p-3.5 rounded-xl border tone-warning flex items-start gap-2.5 text-xs animate-fade-in"
          >
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Text Mode Active:</span> {liveFallbackNotice}
            </div>
          </div>
        )}

        {liveVoice ? (
          <LiveVoiceWorkspace
            sessionId={sessionId}
            questions={questions}
            onFallBackToText={fallBackToTextMode}
            onCompleted={finishLiveVoiceResult}
          />
        ) : (
          <>
            <Card className="p-6 sm:p-8 animate-slide-up">
          <div className="flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-xl border tone-accent flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="font-mono font-bold text-xs">Q{currentIndex + 1}</span>
            </div>
            <div className="flex-1">
              {currentQuestion.isCodingQuestion && currentQuestion.codingMeta?.title && (
                <p className="text-xs font-bold uppercase tracking-wider text-accent mb-1">
                  {currentQuestion.codingMeta.title}
                </p>
              )}
              <h1 className="text-lg sm:text-xl font-semibold text-text-primary leading-relaxed whitespace-pre-line">
                {currentQuestion.text}
              </h1>
            </div>
          </div>

          <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-base border border-border flex items-start gap-2.5">
            <Lightbulb size={15} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--warning)' }} />
            <p className="text-xs text-text-muted leading-relaxed">
              {currentQuestion.isCodingQuestion
                ? 'Choose JavaScript, Python, or Java, read inputs from stdin, write your output to stdout, run tests via Judge0, and submit for AI feedback.'
                : typeConfig.hint}
            </p>
          </div>
        </Card>

        {currentQuestion.isCodingQuestion ? (
          <Card className="p-6 animate-slide-up">
            <CodingWorkspace
              key={`coding-${currentIndex}`}
              question={currentQuestion}
              draftState={currentCodeDraft}
              submission={currentCodeSubmission}
              testRunResult={currentCodeResult}
              isRunning={isRunningCode}
              isSubmitting={isSubmittingCode}
              codeError={codeError}
              onDraftChange={updateCodeDraft}
              onRunCode={runCode}
              onSubmitCode={submitCode}
            />
          </Card>
        ) : (
          <Card className="p-6 animate-slide-up space-y-4">
            <VoiceAnswerInput
              key={currentIndex}
              onAnswer={handleAnswer}
              onDraftChange={updateDraftAnswer}
              isSubmitting={isSubmitting}
              disabled={submitted}
              initialAnswer={currentAnswer || currentDraft}
              submittedMetrics={currentAnswerMetrics}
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
        )}

        {currentEvaluation && (
          <EvaluationCard
            title="AI Evaluation"
            subtitle="Instant multi-dimension analysis"
            evaluation={currentEvaluation}
          />
        )}

        {mode === 'adaptive' && currentDifficultyChange && (
          <Card
            className={`p-4 flex items-center justify-between gap-3 border animate-fade-in ${
              isStepUp ? 'tone-success' : 'tone-warning'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              {isStepUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              <div>
                <span className="font-semibold">
                  Adaptive Difficulty Adjusted:{' '}
                  <span className="capitalize">{currentDifficultyChange.from}</span> →{' '}
                  <span className="capitalize">{currentDifficultyChange.to}</span>
                </span>
                {currentDifficultyChange.reason && (
                  <p className="opacity-90 mt-0.5">{currentDifficultyChange.reason}</p>
                )}
              </div>
            </div>
            <Badge variant={DIFFICULTY_VARIANT[currentDifficultyChange.to] || 'accent'} className="capitalize">
              Next: {currentDifficultyChange.to}
            </Badge>
          </Card>
        )}

        {nextQuestionError && needsNextQuestion && (
          <div
            role="alert"
            className="p-4 rounded-xl border tone-danger flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Failed to generate next adaptive question</p>
                <p className="text-xs opacity-90 mt-0.5">{nextQuestionError}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isGeneratingNext}
              loadingText="Retrying..."
              onClick={generateNextQuestion}
              leftIcon={<RotateCcw size={13} />}
            >
              Generate Next Question
            </Button>
          </div>
        )}

        {/* Follow-Up Question Section (shown under original question when score < 7) */}
        {currentFollowUp && (
          <div className="pl-3 sm:pl-6 border-l-2 border-accent/40 space-y-5 animate-slide-up">
            <Card className="p-6 sm:p-7" style={{ borderColor: 'var(--accent-border)' }}>
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg border tone-accent flex items-center justify-center">
                    <CornerDownRight size={14} />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">
                    Follow-Up Question · Q{currentIndex + 1}
                  </span>
                </div>
                <Badge variant={followUpSubmitted ? 'success' : 'warning'}>
                  {followUpSubmitted ? 'Follow-up Completed' : 'Required (Score < 7)'}
                </Badge>
              </div>

              <p className="text-base sm:text-lg font-semibold text-text-primary leading-relaxed mb-5">
                {currentFollowUp.questionText}
              </p>

              <VoiceAnswerInput
                key={`followup-${currentIndex}`}
                onAnswer={handleFollowUpAnswer}
                onDraftChange={updateFollowUpDraft}
                isSubmitting={isSubmittingFollowUp}
                disabled={followUpSubmitted}
                initialAnswer={currentFollowUp.answerText || currentFollowUpDraft}
                submittedMetrics={
                  currentFollowUp.inputMode === 'voice' ? currentFollowUp.voiceMetrics : null
                }
              />

              {followUpError && !followUpSubmitted && (
                <div
                  role="alert"
                  className="mt-4 p-4 rounded-xl border tone-danger flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold">
                        Follow-up evaluation failed — your answer was preserved
                      </p>
                      <p className="text-xs opacity-90 mt-0.5">{followUpError}</p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => handleFollowUpAnswer(currentFollowUpDraft)}
                    disabled={isSubmittingFollowUp || !currentFollowUpDraft?.trim()}
                    leftIcon={<RotateCcw size={13} />}
                  >
                    Retry
                  </Button>
                </div>
              )}
            </Card>

            {currentFollowUp.evaluation && (
              <EvaluationCard
                title="Follow-Up AI Evaluation"
                subtitle="Evaluated response to follow-up probe"
                evaluation={currentFollowUp.evaluation}
              />
            )}
          </div>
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
            {Array.from({ length: totalCount }).map((_, i) => (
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
                {pendingFollowUpCount > 0
                  ? 'Answer follow-up first'
                  : 'Answer all questions first'}
              </Button>
            )
          ) : (
            <Button
              onClick={goToNext}
              disabled={!submitted || hasPendingFollowUp || isGeneratingNext}
              isLoading={isGeneratingNext}
              loadingText="Generating next..."
              rightIcon={<ChevronRight size={16} />}
            >
              {hasPendingFollowUp ? 'Answer follow-up first' : 'Next Question'}
            </Button>
          )}
        </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Interview;
