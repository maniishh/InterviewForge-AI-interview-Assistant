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
  const [liveVoice, setLiveVoice] = useState(Boolean(saved?.liveVoice));
  const [liveFallbackNotice, setLiveFallbackNotice] = useState(saved?.liveFallbackNotice || '');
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
  const [answerMeta, setAnswerMeta] = useState(saved?.answerMeta || {});
  const [draftAnswers, setDraftAnswers] = useState(saved?.draftAnswers || {});
  const [evaluations, setEvaluations] = useState(saved?.evaluations || {});
  const [followUps, setFollowUps] = useState(saved?.followUps || {});
  const [followUpDrafts, setFollowUpDrafts] = useState(saved?.followUpDrafts || {});
  const [codeDrafts, setCodeDrafts] = useState(saved?.codeDrafts || {});
  const [codeResults, setCodeResults] = useState(saved?.codeResults || {});
  const [codeSubmissions, setCodeSubmissions] = useState(saved?.codeSubmissions || {});
  const [startedAt, setStartedAt] = useState(() => saved?.startedAt || Date.now());
  const [questionElapsed, setQuestionElapsed] = useState(saved?.questionElapsed || {});
  const [questionActiveSince, setQuestionActiveSince] = useState(() => {
    if (saved?.questionActiveSince) return saved.questionActiveSince;
    const idx = saved?.currentIndex || 0;
    if (saved?.sessionId && !saved?.answers?.[idx]) {
      return { [idx]: Date.now() };
    }
    return {};
  });
  const [questionTimes, setQuestionTimes] = useState(saved?.questionTimes || {});
  const [sessionResult, setSessionResult] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isSubmittingCode, setIsSubmittingCode] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [startError, setStartError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [followUpError, setFollowUpError] = useState('');
  const [nextQuestionError, setNextQuestionError] = useState('');
  const [codeError, setCodeError] = useState('');

  useEffect(() => {
    if (sessionId) {
      saveToStorage({
        sessionId,
        mode,
        liveVoice,
        liveFallbackNotice,
        totalQuestions,
        currentDifficulty,
        difficultyHistory,
        questions,
        currentIndex,
        answers,
        answerMeta,
        draftAnswers,
        evaluations,
        followUps,
        followUpDrafts,
        codeDrafts,
        codeResults,
        codeSubmissions,
        startedAt,
        questionElapsed,
        questionActiveSince,
        questionTimes,
      });
    }
  }, [
    sessionId,
    mode,
    liveVoice,
    liveFallbackNotice,
    totalQuestions,
    currentDifficulty,
    difficultyHistory,
    questions,
    currentIndex,
    answers,
    answerMeta,
    draftAnswers,
    evaluations,
    followUps,
    followUpDrafts,
    codeDrafts,
    codeResults,
    codeSubmissions,
    startedAt,
    questionElapsed,
    questionActiveSince,
    questionTimes,
  ]);

  const clearStartError = useCallback(() => setStartError(''), []);
  const clearSubmitError = useCallback(() => setSubmitError(''), []);
  const clearFollowUpError = useCallback(() => setFollowUpError(''), []);
  const clearNextQuestionError = useCallback(() => setNextQuestionError(''), []);
  const clearCodeError = useCallback(() => setCodeError(''), []);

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

  const updateCodeDraft = useCallback(
    (draft) => {
      setCodeDrafts((prev) => ({ ...prev, [currentIndex]: draft }));
    },
    [currentIndex]
  );

  const startInterview = useCallback(
    async ({
      company,
      jobRole,
      difficulty,
      questionCount,
      mode: requestedMode = 'static',
      includeCoding = false,
      liveVoice: requestedLiveVoice = false,
      resumeFile = null,
      jobDescription = '',
    }) => {
      setIsStarting(true);
      setStartError('');
      try {
        const trimmedJD = typeof jobDescription === 'string' ? jobDescription.trim() : '';
        let payload;

        if (resumeFile) {
          const formData = new FormData();
          formData.append('company', company);
          formData.append('jobRole', jobRole);
          formData.append('difficulty', difficulty);
          formData.append('questionCount', String(questionCount));
          formData.append('mode', requestedMode);
          formData.append('includeCoding', String(Boolean(includeCoding)));
          formData.append('liveVoice', String(Boolean(requestedLiveVoice)));
          if (trimmedJD) {
            formData.append('jobDescription', trimmedJD);
          }
          formData.append('resume', resumeFile);
          payload = formData;
        } else {
          payload = {
            company,
            jobRole,
            difficulty,
            questionCount,
            mode: requestedMode,
            includeCoding,
            liveVoice: Boolean(requestedLiveVoice),
            ...(trimmedJD ? { jobDescription: trimmedJD } : {}),
          };
        }

        const { data } = await api.post('/interviews/start', payload);

        const {
          sessionId: id,
          questions: qs,
          mode: sessionMode = 'static',
          liveVoice: sessionLiveVoice = Boolean(requestedLiveVoice),
          totalQuestions: sessionTotal = qs.length,
          currentDifficulty: sessionDiff = difficulty,
          difficultyHistory: sessionHistory = [],
        } = data.data;

        clearStorage();

        const now = Date.now();
        const initActive = { 0: now };

        setSessionId(id);
        setMode(sessionMode);
        setLiveVoice(Boolean(sessionLiveVoice));
        setLiveFallbackNotice('');
        setTotalQuestions(sessionTotal);
        setCurrentDifficulty(sessionDiff);
        setDifficultyHistory(sessionHistory);
        setQuestions(qs);
        setCurrentIndex(0);
        setAnswers({});
        setAnswerMeta({});
        setDraftAnswers({});
        setEvaluations({});
        setFollowUps({});
        setFollowUpDrafts({});
        setCodeDrafts({});
        setCodeResults({});
        setCodeSubmissions({});
        setStartedAt(now);
        setQuestionElapsed({});
        setQuestionActiveSince(initActive);
        setQuestionTimes({});
        setSubmitError('');
        setFollowUpError('');
        setNextQuestionError('');
        setCodeError('');

        saveToStorage({
          sessionId: id,
          mode: sessionMode,
          liveVoice: Boolean(sessionLiveVoice),
          liveFallbackNotice: '',
          totalQuestions: sessionTotal,
          currentDifficulty: sessionDiff,
          difficultyHistory: sessionHistory,
          questions: qs,
          currentIndex: 0,
          answers: {},
          answerMeta: {},
          draftAnswers: {},
          evaluations: {},
          followUps: {},
          followUpDrafts: {},
          codeDrafts: {},
          codeResults: {},
          codeSubmissions: {},
          startedAt: now,
          questionElapsed: {},
          questionActiveSince: initActive,
          questionTimes: {},
        });

        toast.success(
          sessionLiveVoice
            ? `Live voice interview ready — connecting microphone`
            : sessionMode === 'adaptive'
            ? `Adaptive interview started — Question 1 (${sessionDiff}) ready`
            : includeCoding
            ? `Coding round started — ${qs.length} challenges ready`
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
    async (answerText, meta = { inputMode: 'text' }) => {
      if (!sessionId) return null;

      const trimmed = typeof answerText === 'string' ? answerText.trim() : '';
      if (!trimmed) return null;

      setIsSubmitting(true);
      setSubmitError('');
      setNextQuestionError('');
      setDraftAnswers((prev) => ({ ...prev, [currentIndex]: answerText }));

      const now = Date.now();
      const baseElapsed = questionElapsed[currentIndex] || 0;
      const activeSince = questionActiveSince[currentIndex];
      const runningSec =
        !answers[currentIndex] && activeSince
          ? Math.max(0, (now - activeSince) / 1000)
          : 0;
      const timeTakenSeconds = Math.max(0, Math.round(baseElapsed + runningSec));
      const isVoice = meta?.inputMode === 'voice';

      try {
        const { data } = await api.post(`/interviews/${sessionId}/submit`, {
          questionIndex: currentIndex,
          answerText: trimmed,
          timeTakenSeconds,
          inputMode: isVoice ? 'voice' : 'text',
          ...(isVoice && meta?.voiceMetrics ? { voiceMetrics: meta.voiceMetrics } : {}),
        });

        const {
          evaluation,
          followUp,
          inputMode: savedInputMode = isVoice ? 'voice' : 'text',
          voiceMetrics: savedVoiceMetrics = null,
          timeTakenSeconds: savedTime = timeTakenSeconds,
          currentDifficulty: nextDiff,
          difficultyHistory: nextHistory,
          difficultyChange,
          nextQuestion,
          nextQuestionError: genError,
        } = data.data;

        setAnswers((prev) => ({ ...prev, [currentIndex]: trimmed }));
        setAnswerMeta((prev) => ({
          ...prev,
          [currentIndex]:
            savedInputMode === 'voice' && savedVoiceMetrics
              ? { inputMode: 'voice', voiceMetrics: savedVoiceMetrics }
              : { inputMode: 'text', voiceMetrics: null },
        }));
        setEvaluations((prev) => ({ ...prev, [currentIndex]: evaluation }));
        setQuestionTimes((prev) => ({ ...prev, [currentIndex]: savedTime }));
        setQuestionElapsed((prev) => ({ ...prev, [currentIndex]: savedTime }));
        setQuestionActiveSince((prev) => ({ ...prev, [currentIndex]: null }));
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
    [sessionId, currentIndex, answers, questionElapsed, questionActiveSince]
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
    async (answerText, meta = { inputMode: 'text' }) => {
      if (!sessionId) return null;

      const trimmed = typeof answerText === 'string' ? answerText.trim() : '';
      if (!trimmed) return null;

      setIsSubmittingFollowUp(true);
      setFollowUpError('');
      setFollowUpDrafts((prev) => ({ ...prev, [currentIndex]: answerText }));

      const isVoice = meta?.inputMode === 'voice';

      try {
        const { data } = await api.post(`/interviews/${sessionId}/follow-up`, {
          questionIndex: currentIndex,
          answerText: trimmed,
          inputMode: isVoice ? 'voice' : 'text',
          ...(isVoice && meta?.voiceMetrics ? { voiceMetrics: meta.voiceMetrics } : {}),
        });

        const {
          evaluation,
          inputMode: savedInputMode = isVoice ? 'voice' : 'text',
          voiceMetrics: savedVoiceMetrics = null,
        } = data.data;

        setFollowUps((prev) => ({
          ...prev,
          [currentIndex]: {
            ...prev[currentIndex],
            questionIndex: currentIndex,
            answerText: trimmed,
            inputMode: savedInputMode,
            ...(savedInputMode === 'voice' && savedVoiceMetrics
              ? { voiceMetrics: savedVoiceMetrics }
              : {}),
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

  const runCode = useCallback(
    async ({ language, code }) => {
      if (!sessionId) return null;

      setIsRunningCode(true);
      setCodeError('');
      try {
        const { data } = await api.post(`/interviews/${sessionId}/code/run`, {
          questionIndex: currentIndex,
          language,
          code,
        });
        setCodeResults((prev) => ({ ...prev, [currentIndex]: data.data }));
        const { testsPassed, testsTotal } = data.data;
        if (testsPassed === testsTotal) {
          toast.success(`All ${testsTotal} sample tests passed!`);
        } else {
          toast(`Passed ${testsPassed}/${testsTotal} sample tests`);
        }
        return data.data;
      } catch (error) {
        const message =
          error.message || 'Failed to execute code on Judge0. Please try again.';
        setCodeError(message);
        toast.error(message);
        return null;
      } finally {
        setIsRunningCode(false);
      }
    },
    [sessionId, currentIndex]
  );

  const submitCode = useCallback(
    async ({ language, code }) => {
      if (!sessionId) return null;

      setIsSubmittingCode(true);
      setCodeError('');
      setNextQuestionError('');

      const now = Date.now();
      const baseElapsed = questionElapsed[currentIndex] || 0;
      const activeSince = questionActiveSince[currentIndex];
      const runningSec =
        !answers[currentIndex] && activeSince
          ? Math.max(0, (now - activeSince) / 1000)
          : 0;
      const timeTakenSeconds = Math.max(0, Math.round(baseElapsed + runningSec));

      try {
        const { data } = await api.post(`/interviews/${sessionId}/code/submit`, {
          questionIndex: currentIndex,
          language,
          code,
          timeTakenSeconds,
        });

        const {
          testResults,
          evaluation,
          codeSubmission,
          timeTakenSeconds: savedTime = timeTakenSeconds,
          currentDifficulty: nextDiff,
          difficultyHistory: nextHistory,
          difficultyChange,
          nextQuestion,
          nextQuestionError: genError,
        } = data.data;

        setCodeResults((prev) => ({ ...prev, [currentIndex]: testResults }));
        setCodeSubmissions((prev) => ({ ...prev, [currentIndex]: codeSubmission }));
        setAnswers((prev) => ({
          ...prev,
          [currentIndex]: `[${language}] Submitted (${testResults.testsPassed}/${testResults.testsTotal} passed)`,
        }));
        setEvaluations((prev) => ({ ...prev, [currentIndex]: evaluation }));
        setQuestionTimes((prev) => ({ ...prev, [currentIndex]: savedTime }));
        setQuestionElapsed((prev) => ({ ...prev, [currentIndex]: savedTime }));
        setQuestionActiveSince((prev) => ({ ...prev, [currentIndex]: null }));
        setCodeError('');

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

        if (difficultyChange) {
          toast.success(
            `Score: ${evaluation.overallScore}/10 — difficulty adjusted to ${difficultyChange.to}`
          );
        } else {
          toast.success(
            `Submitted (${testResults.testsPassed}/${testResults.testsTotal} passed) · Score: ${evaluation.overallScore}/10`
          );
        }
        return codeSubmission;
      } catch (error) {
        const message =
          error.message || 'Failed to submit and evaluate code. Please retry.';
        setCodeError(message);
        toast.error(message);
        return null;
      } finally {
        setIsSubmittingCode(false);
      }
    },
    [sessionId, currentIndex, answers, questionElapsed, questionActiveSince]
  );

  const switchQuestionTimer = useCallback(
    (fromIndex, toIndex) => {
      const now = Date.now();
      if (!answers[fromIndex] && questionActiveSince[fromIndex]) {
        const delta = Math.max(0, (now - questionActiveSince[fromIndex]) / 1000);
        setQuestionElapsed((prev) => ({
          ...prev,
          [fromIndex]: (prev[fromIndex] || 0) + delta,
        }));
      }
      setQuestionActiveSince((prev) => ({
        ...prev,
        [fromIndex]: null,
        ...(!answers[toIndex] ? { [toIndex]: prev[toIndex] || now } : {}),
      }));
    },
    [answers, questionActiveSince]
  );

  const goToNext = useCallback(async () => {
    setCodeError('');
    setSubmitError('');
    setFollowUpError('');
    const maxIndex =
      (mode === 'adaptive' ? totalQuestions : questions.length) - 1;
    if (currentIndex >= maxIndex) return;

    if (!questions[currentIndex + 1] && mode === 'adaptive') {
      const generated = await generateNextQuestion();
      if (!generated) return;
    }

    const nextIdx = Math.min(currentIndex + 1, Math.max(0, maxIndex));
    switchQuestionTimer(currentIndex, nextIdx);
    setCurrentIndex(nextIdx);
  }, [mode, totalQuestions, questions, currentIndex, generateNextQuestion, switchQuestionTimer]);

  const goToPrev = useCallback(() => {
    setSubmitError('');
    setFollowUpError('');
    setCodeError('');
    const prevIdx = Math.max(currentIndex - 1, 0);
    if (prevIdx !== currentIndex) {
      switchQuestionTimer(currentIndex, prevIdx);
      setCurrentIndex(prevIdx);
    }
  }, [currentIndex, switchQuestionTimer]);

  const fallBackToTextMode = useCallback((reason = '') => {
    setLiveVoice(false);
    setLiveFallbackNotice(
      reason || 'Switched to text interview mode so you can finish your questions.'
    );
    setQuestionActiveSince((prev) => ({
      ...prev,
      [currentIndex]: prev[currentIndex] || Date.now(),
    }));
  }, [currentIndex]);

  const finishLiveVoiceResult = useCallback(
    (resultData) => {
      setSessionResult(resultData);
      clearStorage();
      navigate('/feedback', { state: { result: resultData, sessionId } });
    },
    [navigate, sessionId]
  );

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
  const currentAnswerMetrics =
    answerMeta[currentIndex]?.inputMode === 'voice'
      ? answerMeta[currentIndex].voiceMetrics
      : null;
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
  const currentCodeDraft = codeDrafts[currentIndex] || null;
  const currentCodeResult = codeResults[currentIndex] || null;
  const currentCodeSubmission = codeSubmissions[currentIndex] || null;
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
    liveVoice,
    liveFallbackNotice,
    totalQuestions: expectedQuestionCount,
    currentDifficulty,
    difficultyHistory,
    currentDifficultyChange,
    needsNextQuestion,
    questions,
    currentIndex,
    answers,
    answerMeta,
    draftAnswers,
    evaluations,
    followUps,
    currentCodeDraft,
    currentCodeResult,
    currentCodeSubmission,
    startedAt,
    questionElapsed,
    questionActiveSince,
    questionTimes,
    sessionResult,
    isStarting,
    isSubmitting,
    isSubmittingFollowUp,
    isGeneratingNext,
    isRunningCode,
    isSubmittingCode,
    isCompleting,
    startError,
    submitError,
    followUpError,
    nextQuestionError,
    codeError,
    currentQuestion,
    isLastQuestion,
    currentAnswer,
    currentAnswerMetrics,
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
    runCode,
    submitCode,
    generateNextQuestion,
    updateDraftAnswer,
    updateFollowUpDraft,
    updateCodeDraft,
    clearStartError,
    clearSubmitError,
    clearFollowUpError,
    clearNextQuestionError,
    clearCodeError,
    goToNext,
    goToPrev,
    fallBackToTextMode,
    finishLiveVoiceResult,
    completeInterview,
  };
};

export default useInterview;
