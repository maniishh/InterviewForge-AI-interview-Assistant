'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { invokeController, createInMemorySessionStore } = require('./testHelper');
const Session = require('../models/Session');
const aiService = require('../services/aiService');
const judge0Service = require('../services/judge0Service');
const interviewController = require('../controllers/interviewController');

describe('Interview Submission & Follow-Up Flow (Mocked AI)', () => {
  const origCreate = Session.create;
  const origFindOne = Session.findOne;
  const origFindOneAndUpdate = Session.findOneAndUpdate;
  const origGenQuestions = aiService.generateQuestions;
  const origGenCoding = aiService.generateCodingQuestions;
  const origEval = aiService.evaluateAnswer;
  const origEvalCode = aiService.evaluateCodeAnswer;
  const origFollowUp = aiService.generateFollowUp;
  const origJudge0 = judge0Service.runTestCases;

  afterEach(() => {
    Session.create = origCreate;
    Session.findOne = origFindOne;
    Session.findOneAndUpdate = origFindOneAndUpdate;
    aiService.generateQuestions = origGenQuestions;
    aiService.generateCodingQuestions = origGenCoding;
    aiService.evaluateAnswer = origEval;
    aiService.evaluateCodeAnswer = origEvalCode;
    aiService.generateFollowUp = origFollowUp;
    judge0Service.runTestCases = origJudge0;
  });

  it('submits answer, tracks timeTakenSeconds & voiceMetrics, and generates 1 follow-up when score < 7', async () => {
    const db = createInMemorySessionStore();
    Session.create = db.mockCreate;
    Session.findOne = db.mockFindOne;
    Session.findOneAndUpdate = db.mockFindOneAndUpdate;

    aiService.generateQuestions = async ({ count }) =>
      Array.from({ length: count }, (_, i) => ({
        text: `Question ${i + 1}`,
        type: 'technical',
        category: 'Architecture',
        orderIndex: i,
      }));

    aiService.evaluateAnswer = async () => ({
      technicalScore: 6,
      communicationScore: 6,
      depthScore: 6,
      overallScore: 6.0,
      feedback: 'Good direction, lacked cache invalidation details.',
      strengths: 'Clear structure.',
      improvements: 'Explain cache eviction & stale-read mitigation.',
      suggestedAnswer: 'Use write-through or TTL + pub/sub invalidation.',
      evaluatedAt: new Date(),
    });

    aiService.generateFollowUp = async () => 'How would you prevent cache stampedes on cold keys?';

    const startRes = await invokeController(interviewController.startInterview, {
      user: { _id: 'user-1' },
      body: {
        company: 'Stripe',
        jobRole: 'Backend Engineer',
        difficulty: 'medium',
        questionCount: 3,
      },
    });
    assert.equal(startRes.statusCode, 201);
    assert.equal(startRes.body.data.questions.length, 3);

    const sessionId = startRes.body.data.sessionId;

    // Submit voice answer on Q0 -> score 6.0 triggers follow-up + deterministic voice metrics
    const subRes = await invokeController(interviewController.submitAnswer, {
      user: { _id: 'user-1' },
      params: { id: sessionId },
      body: {
        questionIndex: 0,
        answerText: 'Um we basically put Redis in front of Postgres.',
        timeTakenSeconds: 42,
        inputMode: 'voice',
        voiceMetrics: { durationSeconds: 9, longPauses: 1 },
      },
    });

    assert.equal(subRes.statusCode, 200);
    assert.equal(subRes.body.data.timeTakenSeconds, 42);
    assert.equal(subRes.body.data.inputMode, 'voice');
    assert.equal(subRes.body.data.voiceMetrics.fillerWordCount, 2); // Um, basically
    assert.equal(subRes.body.data.voiceMetrics.longPauses, 1);
    assert.equal(
      subRes.body.data.followUp.questionText,
      'How would you prevent cache stampedes on cold keys?'
    );

    // Duplicate answer submission on Q0 is rejected with 409
    await assert.rejects(
      () =>
        invokeController(interviewController.submitAnswer, {
          user: { _id: 'user-1' },
          params: { id: sessionId },
          body: { questionIndex: 0, answerText: 'Duplicate attempt', inputMode: 'text' },
        }),
      (err) => err.statusCode === 409
    );

    // Submit follow-up answer on Q0 -> succeeds once, rejects duplicate
    aiService.evaluateAnswer = async () => ({
      technicalScore: 8,
      communicationScore: 8,
      depthScore: 8,
      overallScore: 8.0,
      feedback: 'Good mutex/singleflight coverage.',
      strengths: 'Mentioned request coalescing.',
      improvements: 'Mention probabilistic early expiration.',
      suggestedAnswer: 'Use singleflight locks with short jittered TTLs.',
      evaluatedAt: new Date(),
    });

    const fuRes = await invokeController(interviewController.submitFollowUp, {
      user: { _id: 'user-1' },
      params: { id: sessionId },
      body: {
        questionIndex: 0,
        answerText: 'Use singleflight coalescing so only one origin fetch runs.',
        inputMode: 'text',
      },
    });
    assert.equal(fuRes.statusCode, 200);
    assert.equal(fuRes.body.data.voiceMetrics, undefined); // Typed follow-up has no voice metrics

    await assert.rejects(
      () =>
        invokeController(interviewController.submitFollowUp, {
          user: { _id: 'user-1' },
          params: { id: sessionId },
          body: { questionIndex: 0, answerText: 'Second follow-up' },
        }),
      (err) => err.statusCode === 409
    );
  });

  it('executes coding round tests via Judge0 stub and stores in Session.codeSubmissions', async () => {
    const db = createInMemorySessionStore();
    Session.create = db.mockCreate;
    Session.findOne = db.mockFindOne;
    Session.findOneAndUpdate = db.mockFindOneAndUpdate;

    aiService.generateCodingQuestions = async ({ count }) =>
      Array.from({ length: count }, (_, i) => ({
        text: 'Solve Two Sum',
        type: 'technical',
        category: 'Arrays',
        orderIndex: i,
        isCodingQuestion: true,
        codingMeta: {
          title: 'Two Sum',
          starterCode: { javascript: '// js', python: '# py', java: 'class Main {}' },
          testCases: [
            { stdin: '1', expectedOutput: '1', isHidden: false },
            { stdin: '2', expectedOutput: '2', isHidden: true },
          ],
        },
      }));

    judge0Service.runTestCases = async ({ language, testCases }) => ({
      language,
      testsPassed: testCases.length,
      testsTotal: testCases.length,
      results: testCases.map((_, idx) => ({ index: idx, passed: true, status: 'Accepted' })),
    });

    aiService.evaluateCodeAnswer = async () => ({
      technicalScore: 9,
      communicationScore: 8,
      depthScore: 8.5,
      overallScore: 8.5,
      feedback: 'All Judge0 tests pass.',
      strengths: 'Clean O(n) hashmap.',
      improvements: 'Add input validation.',
      suggestedAnswer: 'HashMap single-pass solution.',
      evaluatedAt: new Date(),
    });

    const started = await invokeController(interviewController.startInterview, {
      user: { _id: 'user-1' },
      body: {
        company: 'Google',
        jobRole: 'SWE',
        difficulty: 'medium',
        questionCount: 3,
        includeCoding: true,
      },
    });
    const sessionId = started.body.data.sessionId;

    const runOut = await invokeController(interviewController.runCode, {
      user: { _id: 'user-1' },
      params: { id: sessionId },
      body: { questionIndex: 0, language: 'python', code: 'print(input())' },
    });
    assert.equal(runOut.body.data.testsTotal, 1); // Only visible test cases on Run

    const subCodeOut = await invokeController(interviewController.submitCode, {
      user: { _id: 'user-1' },
      params: { id: sessionId },
      body: { questionIndex: 0, language: 'python', code: 'print(input())', timeTakenSeconds: 95 },
    });
    assert.equal(subCodeOut.statusCode, 200);
    assert.equal(subCodeOut.body.data.testResults.testsPassed, 2); // All test cases on Submit
    assert.equal(db.getStore().codeSubmissions.length, 1);
    assert.equal(db.getStore().codeSubmissions[0].language, 'python');
  });
});
