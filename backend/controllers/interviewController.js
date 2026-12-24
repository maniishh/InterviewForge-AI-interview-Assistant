'use strict';

const Session = require('../models/Session');
const aiService = require('../services/aiService');
const judge0Service = require('../services/judge0Service');
const resumeService = require('../services/resumeService');
const liveVoiceService = require('../services/liveVoiceService');
const { calculateVoiceMetrics } = require('../utils/voiceMetrics');
const logger = require('../utils/logger');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const FOLLOW_UP_SCORE_THRESHOLD = 7;
const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard'];

const getAdaptiveTransition = (currentDifficulty, score, questionIndex) => {
  const from = DIFFICULTY_LEVELS.includes(currentDifficulty)
    ? currentDifficulty
    : 'medium';
  const idx = DIFFICULTY_LEVELS.indexOf(from);

  let to = from;
  let reason = null;

  if (score >= 8) {
    to = DIFFICULTY_LEVELS[Math.min(idx + 1, DIFFICULTY_LEVELS.length - 1)];
    if (to !== from) {
      reason = `Score ${score}/10 (>= 8) — raised difficulty from ${from} to ${to}`;
    }
  } else if (score < 5) {
    to = DIFFICULTY_LEVELS[Math.max(idx - 1, 0)];
    if (to !== from) {
      reason = `Score ${score}/10 (< 5) — lowered difficulty from ${from} to ${to}`;
    }
  }

  return {
    from,
    to,
    changed: to !== from,
    historyEntry: to !== from ? { questionIndex, from, to, reason } : null,
  };
};

const formatEvaluation = (evaluation) => ({
  technicalScore:     evaluation.technicalScore,
  communicationScore: evaluation.communicationScore,
  depthScore:         evaluation.depthScore,
  overallScore:       evaluation.overallScore,
  feedback:           evaluation.feedback,
  strengths:          evaluation.strengths,
  improvements:       evaluation.improvements,
  suggestedAnswer:    evaluation.suggestedAnswer,
});

const generateAdaptiveQuestionForSession = (session, { difficulty, nextIndex, expectedTotal }) => {
  const isCodingRound = (session.questions || []).some((q) => q.isCodingQuestion);
  const resumeText = session.resumeContext || '';
  const jobDescription = session.jobDescription || '';

  if (isCodingRound) {
    return aiService.generateSingleCodingQuestion({
      company: session.company,
      jobRole: session.jobRole,
      difficulty,
      questionIndex: nextIndex,
      previousQuestions: session.questions,
      resumeText,
      jobDescription,
    });
  }
  return aiService.generateSingleQuestion({
    company: session.company,
    jobRole: session.jobRole,
    difficulty,
    questionIndex: nextIndex,
    totalQuestions: expectedTotal,
    previousQuestions: session.questions,
    resumeText,
    jobDescription,
  });
};

exports.startInterview = asyncHandler(async (req, res) => {
  const {
    company,
    jobRole,
    difficulty,
    questionCount,
    mode = 'static',
    includeCoding = false,
    liveVoice = false,
    jobDescription = '',
  } = req.body;

  const isCodingRound = Boolean(includeCoding) && !Boolean(liveVoice);

  logger.updateInterviewContext({
    userId: req.user._id,
    operation: 'start_interview',
  });

  // Extract text in-memory from uploaded PDF resume (file itself is never stored)
  const resumeText = req.file?.buffer
    ? await resumeService.extractTextFromPdfBuffer(req.file.buffer)
    : '';
  const sanitizedJD = resumeService.sanitizeUntrustedContext(
    jobDescription,
    resumeService.MAX_JOB_DESCRIPTION_CHARS
  );

  if (mode === 'adaptive') {
    const firstQuestion = isCodingRound
      ? await aiService.generateSingleCodingQuestion({
          company,
          jobRole,
          difficulty,
          questionIndex: 0,
          previousQuestions: [],
          resumeText,
          jobDescription: sanitizedJD,
        })
      : await aiService.generateSingleQuestion({
          company,
          jobRole,
          difficulty,
          questionIndex: 0,
          totalQuestions: questionCount,
          previousQuestions: [],
          resumeText,
          jobDescription: sanitizedJD,
        });

    const session = await Session.create({
      userId: req.user._id,
      company,
      jobRole,
      difficulty,
      mode: 'adaptive',
      liveVoice: Boolean(liveVoice),
      totalQuestions: questionCount,
      currentDifficulty: difficulty,
      difficultyHistory: [],
      questions: [firstQuestion],
      ...(resumeText ? { resumeContext: resumeText } : {}),
      ...(sanitizedJD ? { jobDescription: sanitizedJD } : {}),
    });

    logger.updateInterviewContext({ interviewId: session._id });
    logger.emit('info', 'interview_started', {
      interviewId: session._id.toString(),
      userId: req.user._id.toString(),
      company,
      jobRole,
      difficulty,
      mode: 'adaptive',
      includeCoding: isCodingRound,
      liveVoice: session.liveVoice,
      questionCount: session.totalQuestions,
      personalized: Boolean(resumeText || sanitizedJD),
    });

    return res.status(201).json({
      success: true,
      data: {
        sessionId: session._id,
        company: session.company,
        jobRole: session.jobRole,
        difficulty: session.difficulty,
        mode: session.mode,
        includeCoding: isCodingRound,
        liveVoice: session.liveVoice,
        personalized: Boolean(resumeText || sanitizedJD),
        totalQuestions: session.totalQuestions,
        currentDifficulty: session.currentDifficulty,
        difficultyHistory: session.difficultyHistory,
        questions: session.questions,
        status: session.status,
      },
      message: 'Adaptive interview session started successfully',
    });
  }

  const questions = isCodingRound
    ? await aiService.generateCodingQuestions({
        company,
        jobRole,
        difficulty,
        count: questionCount,
        resumeText,
        jobDescription: sanitizedJD,
      })
    : await aiService.generateQuestions({
        company,
        jobRole,
        difficulty,
        count: questionCount,
        resumeText,
        jobDescription: sanitizedJD,
      });

  const session = await Session.create({
    userId: req.user._id,
    company,
    jobRole,
    difficulty,
    mode: 'static',
    liveVoice: Boolean(liveVoice),
    totalQuestions: questions.length,
    currentDifficulty: difficulty,
    questions,
    ...(liveVoice && resumeText ? { resumeContext: resumeText } : {}),
    ...(liveVoice && sanitizedJD ? { jobDescription: sanitizedJD } : {}),
  });

  logger.updateInterviewContext({ interviewId: session._id });
  logger.emit('info', 'interview_started', {
    interviewId: session._id.toString(),
    userId: req.user._id.toString(),
    company,
    jobRole,
    difficulty,
    mode: 'static',
    includeCoding: isCodingRound,
    liveVoice: session.liveVoice,
    questionCount: session.questions.length,
    personalized: Boolean(resumeText || sanitizedJD),
  });

  res.status(201).json({
    success: true,
    data: {
      sessionId: session._id,
      company: session.company,
      jobRole: session.jobRole,
      difficulty: session.difficulty,
      mode: session.mode,
      includeCoding: isCodingRound,
      liveVoice: session.liveVoice,
      personalized: Boolean(resumeText || sanitizedJD),
      questions: session.questions,
      status: session.status,
    },
    message: 'Interview session started successfully',
  });
});

exports.submitAnswer = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  logger.updateInterviewContext({
    interviewId: sessionId,
    userId: req.user._id,
    operation: 'submit_answer',
  });
  const {
    questionIndex,
    answerText,
    timeTakenSeconds,
    inputMode = 'text',
    voiceMetrics,
  } = req.body;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const question = session.questions[questionIndex];

  if (!question) {
    throw AppError.badRequest(
      `Question at index ${questionIndex} does not exist`
    );
  }

  const alreadyAnswered = session.answers.some(
    (a) => a.questionIndex === questionIndex
  );

  if (alreadyAnswered) {
    throw AppError.conflict(`Question ${questionIndex + 1} has already been answered`);
  }

  const evaluation = await aiService.evaluateAnswer({
    question,
    answer: answerText,
    company: session.company,
    jobRole: session.jobRole,
  });

  let followUpEntry = null;
  const hasExistingFollowUp = (session.followUps || []).some(
    (f) => f.questionIndex === questionIndex
  );

  if (evaluation.overallScore < FOLLOW_UP_SCORE_THRESHOLD && !hasExistingFollowUp) {
    try {
      const followUpQuestion = await aiService.generateFollowUp({
        question,
        answer: answerText,
        evaluation,
        company: session.company,
        jobRole: session.jobRole,
      });

      followUpEntry = {
        questionIndex,
        questionText: followUpQuestion,
        answerText: '',
        createdAt: new Date(),
      };
    } catch (err) {
      console.warn(`⚠️  Follow-up generation failed for Q${questionIndex + 1}: ${err.message}`);
    }
  }

  const isAdaptive = session.mode === 'adaptive';
  const transition = isAdaptive
    ? getAdaptiveTransition(
        session.currentDifficulty || session.difficulty,
        evaluation.overallScore,
        questionIndex
      )
    : null;

  const normalizedTime =
    typeof timeTakenSeconds === 'number' && Number.isFinite(timeTakenSeconds)
      ? Math.max(0, Math.round(timeTakenSeconds))
      : undefined;

  const isVoice = inputMode === 'voice';
  const computedVoiceMetrics = isVoice
    ? calculateVoiceMetrics({
        text: answerText,
        durationSeconds: voiceMetrics?.durationSeconds ?? normalizedTime ?? 0,
        longPauses: voiceMetrics?.longPauses ?? 0,
      })
    : undefined;

  const pushPayload = {
    answers: {
      text:        answerText,
      questionIndex,
      submittedAt: new Date(),
      inputMode:   isVoice ? 'voice' : 'text',
      ...(normalizedTime !== undefined ? { timeTakenSeconds: normalizedTime } : {}),
      ...(computedVoiceMetrics ? { voiceMetrics: computedVoiceMetrics } : {}),
    },
    evaluations: {
      ...evaluation,
      questionIndex,
    },
  };

  if (followUpEntry) {
    pushPayload.followUps = followUpEntry;
  }

  if (transition?.historyEntry) {
    pushPayload.difficultyHistory = transition.historyEntry;
  }

  const updateFilter = {
    _id: sessionId,
    userId: req.user._id,
    status: 'in-progress',
    'answers.questionIndex': { $ne: questionIndex },
    'evaluations.questionIndex': { $ne: questionIndex },
    ...(followUpEntry ? { 'followUps.questionIndex': { $ne: questionIndex } } : {}),
  };

  const updateOps = {
    $push: pushPayload,
    ...(transition ? { $set: { currentDifficulty: transition.to } } : {}),
  };

  const updatedSession = await Session.findOneAndUpdate(
    updateFilter,
    updateOps,
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    const latestSession = await Session.findOne({
      _id: sessionId,
      userId: req.user._id,
    }).select('status');

    if (!latestSession) {
      throw AppError.notFound('Interview session not found');
    }
    if (latestSession.status !== 'in-progress') {
      throw AppError.conflict('This interview session is already completed');
    }
    throw AppError.conflict(`Question ${questionIndex + 1} has already been answered`);
  }

  let nextQuestion = null;
  let nextQuestionError = null;
  let finalSession = updatedSession;

  if (isAdaptive) {
    const expectedTotal = updatedSession.totalQuestions || 5;
    const nextIndex = updatedSession.questions.length;

    if (nextIndex < expectedTotal && !updatedSession.questions[questionIndex + 1]) {
      try {
        const generated = await generateAdaptiveQuestionForSession(updatedSession, {
          difficulty: transition.to,
          nextIndex,
          expectedTotal,
        });

        const withNext = await Session.findOneAndUpdate(
          {
            _id: sessionId,
            userId: req.user._id,
            status: 'in-progress',
            'questions.orderIndex': { $ne: generated.orderIndex },
          },
          { $push: { questions: generated } },
          { returnDocument: 'after' }
        );

        if (withNext) {
          finalSession = withNext;
          nextQuestion = withNext.questions[withNext.questions.length - 1];
        }
      } catch (err) {
        console.warn(`⚠️  Adaptive Q${nextIndex + 1} generation failed: ${err.message}`);
        nextQuestionError = err.message;
      }
    }
  }

  res.status(200).json({
    success: true,
    data: {
      questionIndex,
      inputMode: isVoice ? 'voice' : 'text',
      ...(normalizedTime !== undefined ? { timeTakenSeconds: normalizedTime } : {}),
      ...(computedVoiceMetrics ? { voiceMetrics: computedVoiceMetrics } : {}),
      evaluation: formatEvaluation(evaluation),
      followUp: followUpEntry
        ? {
            questionIndex,
            questionText: followUpEntry.questionText,
          }
        : null,
      ...(isAdaptive
        ? {
            mode: 'adaptive',
            currentDifficulty: finalSession.currentDifficulty,
            difficultyHistory: finalSession.difficultyHistory,
            difficultyChange: transition.historyEntry,
            totalQuestions: finalSession.totalQuestions,
            nextQuestion,
            ...(nextQuestionError ? { nextQuestionError } : {}),
          }
        : {}),
    },
    message: 'Answer submitted and evaluated successfully',
  });
});

exports.generateNextQuestion = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.mode !== 'adaptive') {
    throw AppError.badRequest('Next-question generation is only available in adaptive mode');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const expectedTotal = session.totalQuestions || 5;
  const nextIndex = session.questions.length;

  if (nextIndex >= expectedTotal) {
    throw AppError.badRequest('All adaptive questions have already been generated');
  }

  const answeredIndices = new Set(session.answers.map((a) => a.questionIndex));
  const hasUnansweredExisting = session.questions.some(
    (_, idx) => !answeredIndices.has(idx)
  );
  if (hasUnansweredExisting) {
    throw AppError.badRequest(
      'Please answer the current question before generating the next question'
    );
  }

  const generated = await generateAdaptiveQuestionForSession(session, {
    difficulty: session.currentDifficulty || session.difficulty,
    nextIndex,
    expectedTotal,
  });

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId: req.user._id,
      status: 'in-progress',
      'questions.orderIndex': { $ne: generated.orderIndex },
    },
    { $push: { questions: generated } },
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    throw AppError.conflict('Next question has already been generated');
  }

  res.status(200).json({
    success: true,
    data: {
      question: updatedSession.questions[updatedSession.questions.length - 1],
      totalQuestions: updatedSession.totalQuestions,
      currentDifficulty: updatedSession.currentDifficulty,
    },
    message: 'Next adaptive question generated successfully',
  });
});

exports.runCode = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  const { questionIndex, language, code } = req.body;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const question = session.questions[questionIndex];
  if (!question) {
    throw AppError.badRequest(`Question at index ${questionIndex} does not exist`);
  }

  if (!question.isCodingQuestion || !question.codingMeta?.testCases?.length) {
    throw AppError.badRequest('This question is not a coding challenge with test cases');
  }

  const visibleCases = question.codingMeta.testCases.filter((tc) => !tc.isHidden);
  const casesToRun = visibleCases.length > 0 ? visibleCases : question.codingMeta.testCases;

  const runResult = await judge0Service.runTestCases({
    language,
    code,
    testCases: casesToRun,
  });

  res.status(200).json({
    success: true,
    data: {
      questionIndex,
      ...runResult,
    },
    message: `Executed ${runResult.testsPassed}/${runResult.testsTotal} sample tests via Judge0`,
  });
});

exports.submitCode = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  const { questionIndex, language, code, timeTakenSeconds } = req.body;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const question = session.questions[questionIndex];
  if (!question) {
    throw AppError.badRequest(`Question at index ${questionIndex} does not exist`);
  }

  if (!question.isCodingQuestion || !question.codingMeta?.testCases?.length) {
    throw AppError.badRequest('This question is not a coding challenge');
  }

  const alreadySubmitted =
    (session.codeSubmissions || []).some((c) => c.questionIndex === questionIndex) ||
    session.answers.some((a) => a.questionIndex === questionIndex);

  if (alreadySubmitted) {
    throw AppError.conflict(`Code for question ${questionIndex + 1} has already been submitted`);
  }

  // Execute all sample and hidden test cases via Judge0 (never executed locally)
  const testResults = await judge0Service.runTestCases({
    language,
    code,
    testCases: question.codingMeta.testCases,
  });

  const evaluation = await aiService.evaluateCodeAnswer({
    question,
    language,
    code,
    testResults,
    company: session.company,
    jobRole: session.jobRole,
  });

  const normalizedTime =
    typeof timeTakenSeconds === 'number' && Number.isFinite(timeTakenSeconds)
      ? Math.max(0, Math.round(timeTakenSeconds))
      : undefined;

  const isAdaptive = session.mode === 'adaptive';
  const transition = isAdaptive
    ? getAdaptiveTransition(
        session.currentDifficulty || session.difficulty,
        evaluation.overallScore,
        questionIndex
      )
    : null;

  const codeSubmissionEntry = {
    questionIndex,
    language,
    code,
    testsPassed: testResults.testsPassed,
    testsTotal: testResults.testsTotal,
    evaluation: {
      ...evaluation,
      questionIndex,
    },
    submittedAt: new Date(),
  };

  const pushPayload = {
    codeSubmissions: codeSubmissionEntry,
    answers: {
      text: `[${language}] Submitted code (${testResults.testsPassed}/${testResults.testsTotal} tests passed)`,
      questionIndex,
      submittedAt: new Date(),
      ...(normalizedTime !== undefined ? { timeTakenSeconds: normalizedTime } : {}),
    },
    evaluations: {
      ...evaluation,
      questionIndex,
    },
  };

  if (transition?.historyEntry) {
    pushPayload.difficultyHistory = transition.historyEntry;
  }

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId: req.user._id,
      status: 'in-progress',
      'codeSubmissions.questionIndex': { $ne: questionIndex },
      'answers.questionIndex': { $ne: questionIndex },
      'evaluations.questionIndex': { $ne: questionIndex },
    },
    {
      $push: pushPayload,
      ...(transition ? { $set: { currentDifficulty: transition.to } } : {}),
    },
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    const latestSession = await Session.findOne({
      _id: sessionId,
      userId: req.user._id,
    }).select('status');

    if (!latestSession) {
      throw AppError.notFound('Interview session not found');
    }
    if (latestSession.status !== 'in-progress') {
      throw AppError.conflict('This interview session is already completed');
    }
    throw AppError.conflict(`Code for question ${questionIndex + 1} has already been submitted`);
  }

  let nextQuestion = null;
  let nextQuestionError = null;
  let finalSession = updatedSession;

  if (isAdaptive) {
    const expectedTotal = updatedSession.totalQuestions || 5;
    const nextIndex = updatedSession.questions.length;

    if (nextIndex < expectedTotal && !updatedSession.questions[questionIndex + 1]) {
      try {
        const generated = await generateAdaptiveQuestionForSession(updatedSession, {
          difficulty: transition.to,
          nextIndex,
          expectedTotal,
        });

        const withNext = await Session.findOneAndUpdate(
          {
            _id: sessionId,
            userId: req.user._id,
            status: 'in-progress',
            'questions.orderIndex': { $ne: generated.orderIndex },
          },
          { $push: { questions: generated } },
          { returnDocument: 'after' }
        );

        if (withNext) {
          finalSession = withNext;
          nextQuestion = withNext.questions[withNext.questions.length - 1];
        }
      } catch (err) {
        console.warn(`⚠️  Adaptive coding Q${nextIndex + 1} generation failed: ${err.message}`);
        nextQuestionError = err.message;
      }
    }
  }

  res.status(200).json({
    success: true,
    data: {
      questionIndex,
      language,
      ...(normalizedTime !== undefined ? { timeTakenSeconds: normalizedTime } : {}),
      testResults,
      evaluation: formatEvaluation(evaluation),
      codeSubmission: {
        questionIndex,
        language,
        code,
        testsPassed: testResults.testsPassed,
        testsTotal: testResults.testsTotal,
        evaluation: formatEvaluation(evaluation),
      },
      ...(isAdaptive
        ? {
            mode: 'adaptive',
            currentDifficulty: finalSession.currentDifficulty,
            difficultyHistory: finalSession.difficultyHistory,
            difficultyChange: transition.historyEntry,
            totalQuestions: finalSession.totalQuestions,
            nextQuestion,
            ...(nextQuestionError ? { nextQuestionError } : {}),
          }
        : {}),
    },
    message: 'Code submitted and evaluated successfully',
  });
});

exports.submitFollowUp = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  const {
    questionIndex,
    answerText,
    timeTakenSeconds,
    inputMode = 'text',
    voiceMetrics,
  } = req.body;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const question = session.questions[questionIndex];
  if (!question) {
    throw AppError.badRequest(`Question at index ${questionIndex} does not exist`);
  }

  const existingFollowUp = (session.followUps || []).find(
    (f) => f.questionIndex === questionIndex
  );

  if (!existingFollowUp) {
    throw AppError.badRequest(
      `No follow-up question exists for question ${questionIndex + 1}`
    );
  }

  if (existingFollowUp.evaluation || existingFollowUp.answerText) {
    throw AppError.conflict(
      `Follow-up for question ${questionIndex + 1} has already been answered`
    );
  }

  const evaluation = await aiService.evaluateAnswer({
    question: {
      text: existingFollowUp.questionText,
      type: question.type,
      category: question.category,
    },
    answer: answerText,
    company: session.company,
    jobRole: session.jobRole,
  });

  const normalizedFollowUpTime =
    typeof timeTakenSeconds === 'number' && Number.isFinite(timeTakenSeconds)
      ? Math.max(0, Math.round(timeTakenSeconds))
      : undefined;

  const isVoiceFollowUp = inputMode === 'voice';
  const computedFollowUpMetrics = isVoiceFollowUp
    ? calculateVoiceMetrics({
        text: answerText,
        durationSeconds: voiceMetrics?.durationSeconds ?? normalizedFollowUpTime ?? 0,
        longPauses: voiceMetrics?.longPauses ?? 0,
      })
    : undefined;

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId: req.user._id,
      status: 'in-progress',
      followUps: {
        $elemMatch: {
          questionIndex,
          answerText: '',
          evaluation: { $exists: false },
        },
      },
    },
    {
      $set: {
        'followUps.$.answerText': answerText,
        'followUps.$.inputMode': isVoiceFollowUp ? 'voice' : 'text',
        ...(computedFollowUpMetrics
          ? { 'followUps.$.voiceMetrics': computedFollowUpMetrics }
          : {}),
        'followUps.$.evaluation': {
          ...evaluation,
          questionIndex,
        },
        'followUps.$.answeredAt': new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    const latestSession = await Session.findOne({
      _id: sessionId,
      userId: req.user._id,
    }).select('status');

    if (!latestSession) {
      throw AppError.notFound('Interview session not found');
    }
    if (latestSession.status !== 'in-progress') {
      throw AppError.conflict('This interview session is already completed');
    }
    throw AppError.conflict(
      `Follow-up for question ${questionIndex + 1} has already been answered`
    );
  }

  res.status(200).json({
    success: true,
    data: {
      questionIndex,
      inputMode: isVoiceFollowUp ? 'voice' : 'text',
      ...(normalizedFollowUpTime !== undefined ? { timeTakenSeconds: normalizedFollowUpTime } : {}),
      ...(computedFollowUpMetrics ? { voiceMetrics: computedFollowUpMetrics } : {}),
      evaluation: formatEvaluation(evaluation),
    },
    message: 'Follow-up answer submitted and evaluated successfully',
  });
});

const getPerformanceLabel = (score) => {
  if (score >= 9) return { label: 'Outstanding', color: 'green'  };
  if (score >= 7) return { label: 'Strong',      color: 'teal'   };
  if (score >= 5) return { label: 'Developing',  color: 'amber'  };
  if (score >= 3) return { label: 'Needs Work',  color: 'orange' };
  return               { label: 'Beginning',   color: 'red'    };
};

const computeSessionSummary = ({ questions, evaluations, followUps = [] }) => {
  const round1 = (n) => Math.round(n * 10) / 10;

  const followUpEvalMap = new Map(
    (followUps || [])
      .filter((f) => f.evaluation)
      .map((f) => [f.questionIndex, f.evaluation])
  );

  const evals = (evaluations || []).map((origEval) => {
    const followUpEval = followUpEvalMap.get(origEval.questionIndex);
    if (!followUpEval) return origEval;

    const technicalScore = round1(
      ((origEval.technicalScore || 0) + (followUpEval.technicalScore || 0)) / 2
    );
    const communicationScore = round1(
      ((origEval.communicationScore || 0) + (followUpEval.communicationScore || 0)) / 2
    );
    const depthScore = round1(
      ((origEval.depthScore || 0) + (followUpEval.depthScore || 0)) / 2
    );
    const overallScore = round1(
      technicalScore * 0.4 + communicationScore * 0.3 + depthScore * 0.3
    );

    return {
      questionIndex: origEval.questionIndex,
      technicalScore,
      communicationScore,
      depthScore,
      overallScore,
    };
  });

  const avg = (arr, key) => {
    if (!arr.length) return 0;
    return round1(arr.reduce((sum, e) => sum + (e[key] || 0), 0) / arr.length);
  };

  const avgTechnicalScore     = avg(evals, 'technicalScore');
  const avgCommunicationScore = avg(evals, 'communicationScore');
  const avgDepthScore         = avg(evals, 'depthScore');
  const overallScore          = round1(
    avgTechnicalScore * 0.4 + avgCommunicationScore * 0.3 + avgDepthScore * 0.3
  );

  const topicScoreMap = {};
  evals.forEach((evaluation) => {
    const question = questions[evaluation.questionIndex];
    if (!question || !question.category) return;
    const category = question.category.trim();
    if (!topicScoreMap[category]) topicScoreMap[category] = [];
    topicScoreMap[category].push(evaluation.overallScore || 0);
  });

  const weakTopics = [];
  const strongTopics = [];
  Object.entries(topicScoreMap).forEach(([category, scores]) => {
    const avgTopicScore = scores.reduce((s, n) => s + n, 0) / scores.length;
    if (avgTopicScore >= 7.0) strongTopics.push(category);
    if (avgTopicScore < 5.5) weakTopics.push(category);
  });

  const questionTypeCount = { technical: 0, behavioral: 0, systemDesign: 0 };
  (questions || []).forEach((q) => {
    if (q.type === 'technical') questionTypeCount.technical++;
    if (q.type === 'behavioral') questionTypeCount.behavioral++;
    if (q.type === 'system-design') questionTypeCount.systemDesign++;
  });

  return {
    overallScore,
    avgTechnicalScore,
    avgCommunicationScore,
    avgDepthScore,
    weakTopics,
    strongTopics,
    questionTypeCount,
    performance: getPerformanceLabel(overallScore),
  };
};

exports.issueLiveVoiceToken = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).select('+resumeContext +jobDescription');

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is already completed');
  }

  const tokenPayload = await liveVoiceService.createEphemeralToken({ session });

  res.status(200).json({
    success: true,
    data: tokenPayload,
    message: 'Short-lived live voice token issued',
  });
});

exports.completeLiveVoice = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  logger.updateInterviewContext({
    interviewId: sessionId,
    userId: req.user._id,
    operation: 'complete_live_voice',
  });
  const { transcript, durationSeconds = 0 } = req.body;

  const session = await Session.findOne({
    _id: sessionId,
    userId: req.user._id,
  });

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }
  if (session.status === 'completed') {
    throw AppError.conflict('Session already completed');
  }
  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is not in progress');
  }

  const maxSeconds = liveVoiceService.getMaxSessionSeconds();
  const cappedDurationSeconds = Math.min(Math.max(0, Math.round(durationSeconds)), maxSeconds);

  const normalizedTranscript = (transcript || [])
    .filter((t) => t && typeof t.text === 'string' && t.text.trim())
    .map((t) => ({
      speaker: t.speaker === 'ai' ? 'ai' : 'user',
      text: t.text.trim(),
      timestamp: t.timestamp ? new Date(t.timestamp) : new Date(),
    }));

  const mapped = liveVoiceService.mapTranscriptToQuestionAnswers(
    session.questions,
    normalizedTranscript
  );

  const answeredItems = mapped.filter((m) => m.answerText.length > 0);
  if (answeredItems.length === 0) {
    throw AppError.badRequest(
      'No spoken answers found in transcript. Continue in text mode or speak before finishing.'
    );
  }

  const perAnswerSeconds = Math.max(
    1,
    Math.round(cappedDurationSeconds / answeredItems.length)
  );

  const answers = [];
  const evaluations = [];

  for (const item of mapped) {
    const answerText =
      item.answerText || 'No verbal response captured for this question during live voice session.';
    const evaluation = await aiService.evaluateAnswer({
      question: item.question,
      answer: item.answerText ? item.answerText : '',
      company: session.company,
      jobRole: session.jobRole,
    });

    const voiceMetrics = item.answerText
      ? calculateVoiceMetrics({
          text: item.answerText,
          durationSeconds: perAnswerSeconds,
          longPauses: 0,
        })
      : undefined;

    answers.push({
      text: answerText,
      questionIndex: item.questionIndex,
      submittedAt: new Date(),
      timeTakenSeconds: item.answerText ? perAnswerSeconds : 0,
      inputMode: item.answerText ? 'voice' : 'text',
      ...(voiceMetrics ? { voiceMetrics } : {}),
    });

    evaluations.push({
      ...evaluation,
      questionIndex: item.questionIndex,
    });
  }

  const summary = computeSessionSummary({
    questions: session.questions,
    evaluations,
    followUps: [],
  });

  const completedAt = new Date();
  const storedDurationMinutes = Math.max(1, Math.round(cappedDurationSeconds / 60));

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId: req.user._id,
      status: 'in-progress',
    },
    {
      status: 'completed',
      liveVoice: true,
      liveTranscript: normalizedTranscript,
      answers,
      evaluations,
      overallScore: summary.overallScore,
      avgTechnicalScore: summary.avgTechnicalScore,
      avgCommunicationScore: summary.avgCommunicationScore,
      avgDepthScore: summary.avgDepthScore,
      weakTopics: summary.weakTopics,
      strongTopics: summary.strongTopics,
      questionTypeCount: summary.questionTypeCount,
      storedDurationMinutes,
      completedAt,
    },
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    throw AppError.conflict('Session already completed');
  }

  const ctxStats = logger.getInterviewContext();
  logger.emit('info', 'interview_completed', {
    interviewId: sessionId,
    userId: req.user._id.toString(),
    liveVoice: true,
    overallScore: summary.overallScore,
    durationMinutes: storedDurationMinutes,
    totalQuestions: session.questions.length,
    answeredQuestions: answeredItems.length,
    ...(ctxStats?.aiCalls ? { tokenUsage: { promptTokens: ctxStats.promptTokens, completionTokens: ctxStats.completionTokens, totalTokens: ctxStats.totalTokens }, aiLatencyMs: ctxStats.aiLatencyMs } : {}),
  });

  res.status(200).json({
    success: true,
    data: {
      session: updatedSession.toJSON(),
      overallScore: summary.overallScore,
      avgTechnicalScore: summary.avgTechnicalScore,
      avgCommunicationScore: summary.avgCommunicationScore,
      avgDepthScore: summary.avgDepthScore,
      weakTopics: summary.weakTopics,
      strongTopics: summary.strongTopics,
      performance: summary.performance,
      durationMinutes: storedDurationMinutes,
      totalQuestions: session.questions.length,
      answeredQuestions: answeredItems.length,
      followUpsCount: 0,
    },
    message: 'Live voice interview evaluated and saved successfully',
  });
});

exports.completeInterview = asyncHandler(async (req, res) => {
  const { id: sessionId } = req.params;
  logger.updateInterviewContext({
    interviewId: sessionId,
    userId: req.user._id,
    operation: 'complete_interview',
  });

  const session = await Session.findOne({
    _id:    sessionId,
    userId: req.user._id,
  });

  if (!session)                       throw AppError.notFound('Interview session not found');
  if (session.status === 'completed') throw AppError.conflict('Session already completed');
  if (session.status !== 'in-progress') {
    throw AppError.badRequest('This interview session is not in progress');
  }

  const totalQuestions = session.questions.length;
  if (totalQuestions === 0) {
    throw AppError.badRequest('This interview session has no questions to complete');
  }

  const expectedTotal =
    session.mode === 'adaptive'
      ? session.totalQuestions || totalQuestions
      : totalQuestions;

  if (session.mode === 'adaptive' && totalQuestions < expectedTotal) {
    throw AppError.badRequest(
      `Please answer all adaptive questions before completing the interview (${totalQuestions}/${expectedTotal} generated)`
    );
  }

  const answeredIndices = new Set(session.answers.map(a => a.questionIndex));
  const evaluatedIndices = new Set(session.evaluations.map(e => e.questionIndex));
  const unansweredQuestions = session.questions
    .map((_, idx) => idx)
    .filter(idx => !answeredIndices.has(idx) || !evaluatedIndices.has(idx));

  if (unansweredQuestions.length > 0) {
    throw AppError.badRequest(
      `Please answer all questions before completing the interview (${totalQuestions - unansweredQuestions.length}/${totalQuestions} answered)`
    );
  }

  const pendingFollowUps = (session.followUps || []).filter(
    (f) => !f.answerText || !f.evaluation
  );

  if (pendingFollowUps.length > 0) {
    throw AppError.badRequest(
      `Please answer all follow-up questions before completing the interview (${pendingFollowUps.length} pending)`
    );
  }

  const {
    overallScore,
    avgTechnicalScore,
    avgCommunicationScore,
    avgDepthScore,
    weakTopics,
    strongTopics,
    questionTypeCount,
    performance,
  } = computeSessionSummary({
    questions: session.questions,
    evaluations: session.evaluations,
    followUps: session.followUps,
  });

  const completedAt = new Date();
  const storedDurationMinutes = Math.round(
    (completedAt - session.startedAt) / 60000
  );

  const updatedSession = await Session.findOneAndUpdate(
    {
      _id:    sessionId,
      userId: req.user._id,
      status: 'in-progress',
    },
    {
      status:                'completed',
      overallScore,
      avgTechnicalScore,
      avgCommunicationScore,
      avgDepthScore,
      completedAt,
      weakTopics,
      strongTopics,
      storedDurationMinutes,
      questionTypeCount,
    },
    { returnDocument: 'after' }
  );

  if (!updatedSession) {
    throw AppError.conflict('Session already completed');
  }

  logger.emit('info', 'interview_completed', {
    interviewId: sessionId,
    userId: req.user._id.toString(),
    liveVoice: false,
    overallScore,
    durationMinutes: storedDurationMinutes,
    totalQuestions: session.questions.length,
    answeredQuestions: session.answers.length,
  });

  res.status(200).json({
    success: true,
    data: {
      session:              updatedSession.toJSON(),
      overallScore,
      avgTechnicalScore,
      avgCommunicationScore,
      avgDepthScore,
      weakTopics,
      strongTopics,
      performance,
      durationMinutes:      storedDurationMinutes,
      totalQuestions:       session.questions.length,
      answeredQuestions:    session.answers.length,
      followUpsCount:       (session.followUps || []).length,
    },
    message: 'Interview completed successfully',
  });
});

exports.getSession = asyncHandler(async (req, res) => {
  const session = await Session.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!session) {
    throw AppError.notFound('Interview session not found');
  }

  res.status(200).json({
    success: true,
    data: { session: session.toJSON() },
  });
});
