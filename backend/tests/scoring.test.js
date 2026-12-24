'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { invokeController, createInMemorySessionStore } = require('./testHelper');
const Session = require('../models/Session');
const responseParser = require('../utils/responseParser');
const aiService = require('../services/aiService');
const interviewController = require('../controllers/interviewController');

describe('Scoring, Validation & Session Completion (Mocked AI)', () => {
  const origFindOne = Session.findOne;
  const origFindOneAndUpdate = Session.findOneAndUpdate;
  const origEval = aiService.evaluateAnswer;

  afterEach(() => {
    Session.findOne = origFindOne;
    Session.findOneAndUpdate = origFindOneAndUpdate;
    aiService.evaluateAnswer = origEval;
  });

  it('responseParser computes weighted overallScore and rejects missing/invalid scores or feedback', () => {
    const parsed = responseParser.parseEvaluation(
      JSON.stringify({
        technicalScore: 9,
        communicationScore: 8,
        depthScore: 7,
        overallScore: 1, // ignored; server formula recomputes weighted score
        feedback: 'Solid explanation with good clarity.',
        strengths: 'Accurate complexity.',
        improvements: 'Cover concurrency edge cases.',
        suggestedAnswer: 'Use locks or CAS.',
      })
    );
    // 9*0.4 + 8*0.3 + 7*0.3 = 3.6 + 2.4 + 2.1 = 8.1
    assert.equal(parsed.overallScore, 8.1);

    assert.throws(() =>
      responseParser.parseEvaluation(
        JSON.stringify({
          technicalScore: 9,
          communicationScore: null,
          depthScore: 8,
          feedback: 'Good',
        })
      )
    );

    assert.throws(() =>
      responseParser.parseEvaluation(
        JSON.stringify({
          technicalScore: 8,
          communicationScore: 8,
          depthScore: 8,
          feedback: '',
        })
      )
    );
  });

  it('blocks completion with unanswered questions or pending follow-ups and blends scores once complete', async () => {
    const db = createInMemorySessionStore();
    Session.findOne = db.mockFindOne;
    Session.findOneAndUpdate = db.mockFindOneAndUpdate;

    db.setStore({
      _id: 'sess-score-1',
      userId: 'user-1',
      company: 'Amazon',
      jobRole: 'SDE-2',
      difficulty: 'medium',
      mode: 'static',
      status: 'in-progress',
      startedAt: new Date(Date.now() - 180000),
      questions: [
        { text: 'Q1', type: 'technical', category: 'Databases', orderIndex: 0 },
        { text: 'Q2', type: 'system-design', category: 'Caching', orderIndex: 1 },
      ],
      answers: [
        { text: 'A1', questionIndex: 0 },
      ],
      evaluations: [
        { technicalScore: 6, communicationScore: 6, depthScore: 6, overallScore: 6.0, questionIndex: 0 },
      ],
      followUps: [
        { questionIndex: 0, questionText: 'Probe Q1?', answerText: '' },
      ],
      toJSON() { return { ...this, id: this._id }; },
    });

    // Q2 missing -> 400
    await assert.rejects(
      () =>
        invokeController(interviewController.completeInterview, {
          user: { _id: 'user-1' },
          params: { id: 'sess-score-1' },
        }),
      (err) => err.statusCode === 400
    );

    // Add Q2 answer, still pending follow-up on Q1 -> 400
    db.getStore().answers.push({ text: 'A2', questionIndex: 1 });
    db.getStore().evaluations.push({
      technicalScore: 4,
      communicationScore: 5,
      depthScore: 4,
      overallScore: 4.3,
      questionIndex: 1,
    });

    await assert.rejects(
      () =>
        invokeController(interviewController.completeInterview, {
          user: { _id: 'user-1' },
          params: { id: 'sess-score-1' },
        }),
      (err) => err.statusCode === 400
    );

    // Complete Q1 follow-up with strong 8/8/8 -> Q1 blends to 7/7/7 (7.0 Strong topic: Databases)
    db.getStore().followUps[0].answerText = 'MVCC isolation details';
    db.getStore().followUps[0].evaluation = {
      questionIndex: 0,
      technicalScore: 8,
      communicationScore: 8,
      depthScore: 8,
      overallScore: 8.0,
    };

    const done = await invokeController(interviewController.completeInterview, {
      user: { _id: 'user-1' },
      params: { id: 'sess-score-1' },
    });

    assert.equal(done.statusCode, 200);
    // Avg technical = (7 + 4)/2 = 5.5, comm = (7 + 5)/2 = 6.0, depth = (7 + 4)/2 = 5.5
    // Overall = 5.5*0.4 + 6.0*0.3 + 5.5*0.3 = 2.2 + 1.8 + 1.65 = 5.65 -> 5.7
    assert.equal(done.body.data.avgTechnicalScore, 5.5);
    assert.equal(done.body.data.avgCommunicationScore, 6.0);
    assert.equal(done.body.data.avgDepthScore, 5.5);
    assert.equal(done.body.data.overallScore, 5.7);
    assert.deepEqual(done.body.data.strongTopics, ['Databases']);
    assert.deepEqual(done.body.data.weakTopics, ['Caching']);
    assert.equal(done.body.data.performance.label, 'Developing');
  });

  it('scores live voice transcripts via mocked aiService.evaluateAnswer and completes session', async () => {
    const db = createInMemorySessionStore();
    Session.findOne = db.mockFindOne;
    Session.findOneAndUpdate = db.mockFindOneAndUpdate;

    db.setStore({
      _id: 'sess-live-score',
      userId: 'user-1',
      company: 'Meta',
      jobRole: 'SWE',
      difficulty: 'hard',
      mode: 'static',
      liveVoice: true,
      status: 'in-progress',
      startedAt: new Date(Date.now() - 200000),
      questions: [
        { text: 'Design news feed', type: 'system-design', category: 'Feed Systems', orderIndex: 0 },
      ],
      answers: [],
      evaluations: [],
      followUps: [],
      toJSON() { return { ...this, id: this._id }; },
    });

    aiService.evaluateAnswer = async () => ({
      technicalScore: 9,
      communicationScore: 9,
      depthScore: 9,
      overallScore: 9.0,
      feedback: 'Excellent fan-out analysis.',
      strengths: 'Hybrid push/pull covered clearly.',
      improvements: 'Mention celebrity hot-key partitioning.',
      suggestedAnswer: 'Hybrid fan-out on write/read.',
      evaluatedAt: new Date(),
    });

    const out = await invokeController(interviewController.completeLiveVoice, {
      user: { _id: 'user-1' },
      params: { id: 'sess-live-score' },
      body: {
        transcript: [
          { speaker: 'ai', text: 'Question 1: Design news feed.' },
          { speaker: 'user', text: 'We use hybrid fanout for regular vs celebrity users.' },
        ],
        durationSeconds: 180,
      },
    });

    assert.equal(out.statusCode, 200);
    assert.equal(out.body.data.overallScore, 9.0);
    assert.equal(out.body.data.performance.label, 'Outstanding');
    assert.deepEqual(out.body.data.strongTopics, ['Feed Systems']);
  });
});
