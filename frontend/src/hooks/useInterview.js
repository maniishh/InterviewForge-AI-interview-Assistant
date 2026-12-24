// src/hooks/useInterview.js
import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axiosInstance';

const STORAGE_KEY = 'interviewforge_session';

const saveToStorage = (data) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors in restricted environments
  }
};

const loadFromStorage = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const clearStorage = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
};

const useInterview = () => {
  const navigate = useNavigate();

  const saved = loadFromStorage();

  const [sessionId, setSessionId] = useState(saved?.sessionId || null);
  const [mode, setMode] = useState(saved?.mode || 'static');
  const [totalQuestions, setTotalQuestions] = useState(
    saved?.totalQuestions ?? saved?.questions?.length ?? 0
  );
  const [currentDifficulty, setCurrentDifficulty] = useState(
    saved?.currentDifficulty || 'medium'
  );
  const [difficultyHistory, setDifficultyHistory] = useState(
    saved?.difficultyHistory || []
  );
  const [questions, setQuestions] = useState(saved?.questions || []);
  const [currentIndex, setCurrentIndex] = useState(saved?.currentIndex || 0);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [draftAnswers, setDraftAnswers] = useState(saved?.draftAnswers || {});
  const [evaluations, setEvaluations] = useState(saved?.evaluations || {});
  const [followUps, setFollowUps] = useState(saved?.followUps || {});
  const [followUpDrafts, setFollowUpDrafts] = useState(saved?.followUpDrafts || {});
  const [sessionResult, setSessionResult] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [startError, setStartError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [followUpError, setFollowUpError] = useState('');
  const [nextQuestionError, setNextQuestionError] = useState('');

  useEffect(() => {
    if (sessionId) {
      saveToStorage({
        sessionId,
        mode,
        totalQuestions,
        currentDifficulty,
        difficultyHistory,
        questions,
        currentIndex,
        answers,
        draftAnswers,
        evaluations,
        followUps,
        followUpDrafts,
      });
    }
  }, [
    sessionId,
    mode,
    totalQuestions,
    currentDifficulty,
    difficultyHistory,
    questions,
    currentIndex,
    answers,
    draftAnswers,
    evaluations,
    followUps,
    followUpDrafts,
  ]);

  const clearStartError = useCallback(() => setStartError(''), []);
  const clearSubmitError = useCallback(() => setSubmitError(''), []);
  const clearFollowUpError = useCallback(() => setFollowUpError(''), []);
  const clearNextQuestionError = useCallback(() => setNextQuestionError(''), []);

  const updateDraftAnswer = useCallback(
    (text) => {
      setDraftAnswers((prev) => ({ ...prev, [currentIndex]: text }));
    },
    [currentIndex]
  );

  const updateFollowUpDraft = useCallback(
    (text) => {
      setFollowUpDrafts((prev) => ({ ...prev, [currentIndex]: text }));
    },
    [currentIndex]
  );

  const startInterview = useCallback(
    async ({ company, jobRole, difficulty, questionCount, mode: requestedMode = 'static' }) => {
      setIsStarting(true);
      setStartError('');
      try {
        const { data } = await api.post('/interviews/start', {
          company,
          jobRole,
          difficulty,
          questionCount,
          mode: requestedMode,
        });

        const {
          sessionId: id,
          questions: qs,
          mode: sessionMode = 'static',
          totalQuestions: sessionTotal = qs.length,
          currentDifficulty: sessionDiff = difficulty,
          difficultyHistory: sessionHistory = [],
        } = data.data;

        clearStorage();

        setSessionId(id);
        setMode(sessionMode);
        setTotalQuestions(sessionTotal);
        setCurrentDifficulty(sessionDiff);
        setDifficultyHistory(sessionHistory);
        setQuestions(qs);
        setCurrentIndex(0);
        setAnswers({});
        setDraftAnswers({});
        setEvaluations({});
        setFollowUps({});
        setFollowUpDrafts({});
        setSubmitError('');
        setFollowUpError('');
        setNextQuestionError('');

        saveToStorage({
          sessionId: id,
          mode: sessionMode,
          totalQuestions: sessionTotal,
          currentDifficulty: sessionDiff,
          difficultyHistory: sessionHistory,
          questions: qs,
          currentIndex: 0,
          answers: {},
          draftAnswers: {},
          evaluations: {},
          followUps: {},
          followUpDrafts: {},
        });

        toast.success(
          sessionMode === 'adaptive'
            ? `Adaptive interview started — Question 1 (${sessionDiff}) ready`
            : `Interview started — ${qs.length} questions ready`
        );
        navigate('/interview');
        return true;
      } catch (error) {
        const message =
          error.message || 'Failed to generate interview questions. Please try again.';
        setStartError(message);
        toast.error(message);
        return false;
      } finally {
        setIsStarting(false);
      }
    },
    [navigate]
  );

  const submitAnswer = useCallback(
    async (answerText) => {
      if (!sessionId) return null;

      const trimmed = typeof answerText === 'string' ? answerText.trim() : '';
      if (!trimmed) return null;

      setIsSubmitting(true);
      setSubmitError('');
      setNextQuestionError('');
      setDraftAnswers((prev) => ({ ...prev, [currentIndex]: answerText }));

      try {
        const { data } = await api.post(`/interviews/${sessionId}/submit`, {
          questionIndex: currentIndex,
          answerText: trimmed,
        });

        const {
          evaluation,
          followUp,
          currentDifficulty: nextDiff,
          difficultyHistory: nextHistory,
          difficultyChange,
          nextQuestion,
          nextQuestionError: genError,
        } = data.data;

        setAnswers((prev) => ({ ...prev, [currentIndex]: trimmed }));
        setEvaluations((prev) => ({ ...prev, [currentIndex]: evaluation }));
        setSubmitError('');

        if (nextDiff) {
          setCurrentDifficulty(nextDiff);
        }

        if (Array.isArray(nextHistory)) {
          setDifficultyHistory(nextHistory);
        }

        if (nextQuestion) {
          setQuestions((prev) =>
            prev.some((q) => q.orderIndex === nextQuestion.orderIndex)
              ? prev
              : [...prev, nextQuestion]
          );
        }

        if (genError) {
          setNextQuestionError(genError);
        }

        if (followUp?.questionText) {
          setFollowUps((prev) => ({
            ...prev,
            [currentIndex]: {
              questionIndex: currentIndex,
              questionText: followUp.questionText,
              answerText: '',
              evaluation: null,
            },
          }));
          toast(`Score: ${evaluation.overallScore}/10 — follow-up question generated`);
        } else if (difficultyChange) {
          toast.success(
            `Score: ${evaluation.overallScore}/10 — difficulty adjusted to ${difficultyChange.to}`
          );
        } else {
          toast.success(`Score: ${evaluation.overallScore}/10`);
        }

        return evaluation;
      } catch (error) {
        const message =
          error.message || 'Failed to evaluate your answer. Please retry.';
        setSubmitError(message);
        toast.error(message);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [sessionId, currentIndex]
  );

  const generateNextQuestion = useCallback(async () => {
    if (!sessionId) return null;

    setIsGeneratingNext(true);
    setNextQuestionError('');
    try {
      const { data } = await api.post(`/interviews/${sessionId}/next-question`);
      const { question, currentDifficulty: nextDiff } = data.data;

      if (nextDiff) {
        setCurrentDifficulty(nextDiff);
      }

      if (question) {
        setQuestions((prev) =>
          prev.some((q) => q.orderIndex === question.orderIndex)
            ? prev
            : [...prev, question]
        );
      }

      return question;
    } catch (error) {
      const message =
        error.message || 'Failed to generate the next question. Please retry.';
      setNextQuestionError(message);
      toast.error(message);
      return null;
    } finally {
      setIsGeneratingNext(false);
    }
  }, [sessionId]);

  const submitFollowUp = useCallback(
    async (answerText) => {
      if (!sessionId) return null;

      const trimmed = typeof answerText === 'string' ? answerText.trim() : '';
      if (!trimmed) return null;

      setIsSubmittingFollowUp(true);
      setFollowUpError('');
      setFollowUpDrafts((prev) => ({ ...prev, [currentIndex]: answerText }));

      try {
        const { data } = await api.post(`/interviews/${sessionId}/follow-up`, {
          questionIndex: currentIndex,
          answerText: trimmed,
        });

        const { evaluation } = data.data;

        setFollowUps((prev) => ({
          ...prev,
          [currentIndex]: {
            ...prev[currentIndex],
            questionIndex: currentIndex,
            answerText: trimmed,
            evaluation,
          },
        }));
        setFollowUpError('');

        toast.success(`Follow-up score: ${evaluation.overallScore}/10`);
        return evaluation;
      } catch (error) {
        const message =
          error.message || 'Failed to evaluate follow-up answer. Please retry.';
        setFollowUpError(message);
        toast.error(message);
        return null;
      } finally {
        setIsSubmittingFollowUp(false);
      }
    },
    [sessionId, currentIndex]
  );

  const goToNext = useCallback(async () => {
    setSubmitError('');
    setFollowUpError('');
    const maxIndex =
      (mode === 'adaptive' ? totalQuestions : questions.length) - 1;
    if (currentIndex >= maxIndex) return;

    if (!questions[currentIndex + 1] && mode === 'adaptive') {
      const generated = await generateNextQuestion();
      if (!generated) return;
    }

    setCurrentIndex((i) => Math.min(i + 1, Math.max(0, maxIndex)));
  }, [mode, totalQuestions, questions, currentIndex, generateNextQuestion]);

  const goToPrev = useCallback(() => {
    setSubmitError('');
    setFollowUpError('');
    setCurrentIndex((i) => Math.max(i - 1, 0));
  }, []);

  const completeInterview = useCallback(async () => {
    if (!sessionId) return;

    setIsCompleting(true);
    try {
      const { data } = await api.post(`/interviews/${sessionId}/complete`);
      setSessionResult(data.data);
      clearStorage();
      toast.success('Interview complete!');
      navigate('/feedback', { state: { result: data.data, sessionId } });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsCompleting(false);
    }
  }, [sessionId, navigate]);

  const expectedQuestionCount =
    mode === 'adaptive' ? totalQuestions || questions.length : questions.length;
  const currentQuestion = questions[currentIndex] || null;
  const isLastQuestion =
    expectedQuestionCount > 0 && currentIndex === expectedQuestionCount - 1;
  const currentAnswer = answers[currentIndex] || '';
  const currentDraft = draftAnswers[currentIndex] ?? currentAnswer;
  const currentEvaluation = evaluations[currentIndex] || null;
  const currentFollowUp = followUps[currentIndex] || null;
  const currentFollowUpDraft =
    followUpDrafts[currentIndex] ?? currentFollowUp?.answerText ?? '';
  const hasPendingFollowUp = Boolean(currentFollowUp && !currentFollowUp.evaluation);
  const pendingFollowUpCount = Object.values(followUps).filter(
    (f) => f && !f.evaluation
  ).length;
  const answeredCount = Object.keys(answers).length;
  const allAnswered =
    answeredCount === expectedQuestionCount &&
    expectedQuestionCount > 0 &&
    pendingFollowUpCount === 0;
  const progress =
    expectedQuestionCount > 0 ? (answeredCount / expectedQuestionCount) * 100 : 0;
  const currentDifficultyChange =
    difficultyHistory.find((h) => h.questionIndex === currentIndex) || null;
  const needsNextQuestion =
    mode === 'adaptive' &&
    Boolean(currentEvaluation) &&
    !isLastQuestion &&
    !questions[currentIndex + 1];

  return {
    sessionId,
    mode,
    totalQuestions: expectedQuestionCount,
    currentDifficulty,
    difficultyHistory,
    currentDifficultyChange,
    needsNextQuestion,
    questions,
    currentIndex,
    answers,
    draftAnswers,
    evaluations,
    followUps,
    sessionResult,
    isStarting,
    isSubmitting,
    isSubmittingFollowUp,
    isGeneratingNext,
    isCompleting,
    startError,
    submitError,
    followUpError,
    nextQuestionError,
    currentQuestion,
    isLastQuestion,
    currentAnswer,
    currentDraft,
    currentEvaluation,
    currentFollowUp,
    currentFollowUpDraft,
    hasPendingFollowUp,
    pendingFollowUpCount,
    answeredCount,
    allAnswered,
    progress,
    startInterview,
    submitAnswer,
    submitFollowUp,
    generateNextQuestion,
    updateDraftAnswer,
    updateFollowUpDraft,
    clearStartError,
    clearSubmitError,
    clearFollowUpError,
    clearNextQuestionError,
    goToNext,
    goToPrev,
    completeInterview,
  };
};

export default useInterview;
