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
  const [questions, setQuestions] = useState(saved?.questions || []);
  const [currentIndex, setCurrentIndex] = useState(saved?.currentIndex || 0);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [draftAnswers, setDraftAnswers] = useState(saved?.draftAnswers || {});
  const [evaluations, setEvaluations] = useState(saved?.evaluations || {});
  const [sessionResult, setSessionResult] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [startError, setStartError] = useState('');
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (sessionId) {
      saveToStorage({
        sessionId,
        questions,
        currentIndex,
        answers,
        draftAnswers,
        evaluations,
      });
    }
  }, [sessionId, questions, currentIndex, answers, draftAnswers, evaluations]);

  const clearStartError = useCallback(() => setStartError(''), []);
  const clearSubmitError = useCallback(() => setSubmitError(''), []);

  const updateDraftAnswer = useCallback(
    (text) => {
      setDraftAnswers((prev) => ({ ...prev, [currentIndex]: text }));
    },
    [currentIndex]
  );

  const startInterview = useCallback(
    async ({ company, jobRole, difficulty, questionCount }) => {
      setIsStarting(true);
      setStartError('');
      try {
        const { data } = await api.post('/interviews/start', {
          company,
          jobRole,
          difficulty,
          questionCount,
        });

        const { sessionId: id, questions: qs } = data.data;

        clearStorage();

        setSessionId(id);
        setQuestions(qs);
        setCurrentIndex(0);
        setAnswers({});
        setDraftAnswers({});
        setEvaluations({});
        setSubmitError('');

        saveToStorage({
          sessionId: id,
          questions: qs,
          currentIndex: 0,
          answers: {},
          draftAnswers: {},
          evaluations: {},
        });

        toast.success(`Interview started — ${qs.length} questions ready`);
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
      setDraftAnswers((prev) => ({ ...prev, [currentIndex]: answerText }));

      try {
        const { data } = await api.post(`/interviews/${sessionId}/submit`, {
          questionIndex: currentIndex,
          answerText: trimmed,
        });

        const { evaluation } = data.data;

        setAnswers((prev) => ({ ...prev, [currentIndex]: trimmed }));
        setEvaluations((prev) => ({ ...prev, [currentIndex]: evaluation }));
        setSubmitError('');

        toast.success(`Score: ${evaluation.overallScore}/10`);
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

  const goToNext = useCallback(() => {
    setSubmitError('');
    setCurrentIndex((i) => Math.min(i + 1, questions.length - 1));
  }, [questions.length]);

  const goToPrev = useCallback(() => {
    setSubmitError('');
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

  const currentQuestion = questions[currentIndex] || null;
  const isLastQuestion = currentIndex === questions.length - 1;
  const currentAnswer = answers[currentIndex] || '';
  const currentDraft = draftAnswers[currentIndex] ?? currentAnswer;
  const currentEvaluation = evaluations[currentIndex] || null;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length && questions.length > 0;
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return {
    sessionId,
    questions,
    currentIndex,
    answers,
    draftAnswers,
    evaluations,
    sessionResult,
    isStarting,
    isSubmitting,
    isCompleting,
    startError,
    submitError,
    currentQuestion,
    isLastQuestion,
    currentAnswer,
    currentDraft,
    currentEvaluation,
    answeredCount,
    allAnswered,
    progress,
    startInterview,
    submitAnswer,
    updateDraftAnswer,
    clearStartError,
    clearSubmitError,
    goToNext,
    goToPrev,
    completeInterview,
  };
};

export default useInterview;
