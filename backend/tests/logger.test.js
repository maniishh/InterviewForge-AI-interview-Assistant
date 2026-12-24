'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

require('./testHelper');
const logger = require('../utils/logger');

describe('Structured Logging & Sensitive Field Redaction', () => {
  it('records latency, errors, and token usage per interview while stripping answers, resumes, and secrets', () => {
    const captured = [];
    const sink = (line, obj) => captured.push({ line, obj });

    logger.runWithInterviewContext(
      { interviewId: 'interview-999', userId: 'user-42', operation: 'evaluate_answer' },
      () => {
        logger.recordAiCallMetrics(
          {
            operation: 'evaluate_answer',
            provider: 'gemini',
            model: 'gemini-3.5-flash-lite',
            latencyMs: 348,
            promptTokens: 210,
            completionTokens: 95,
            totalTokens: 305,
            success: true,
          },
          sink
        );

        // Attempt to emit payload accidentally containing sensitive fields & secret patterns
        logger.emit(
          'error',
          'interview_error_sample',
          {
            latencyMs: 120,
            errorCode: 'AI_PARSE_ERROR',
            errorMessage: 'Failed call with key sk-secret1234567890 and Bearer my.jwt.token',
            answerText: 'CANDIDATE_SECRET_ANSWER',
            resumeContext: 'CANDIDATE_PRIVATE_RESUME',
            jobDescription: 'CONFIDENTIAL_JD',
            apiKey: 'AIzaSecretKey123456789',
            password: 'SuperSecretPassword1',
          },
          sink
        );
      }
    );

    assert.equal(captured.length, 2);

    const [aiLog, errLog] = captured;
    assert.equal(aiLog.obj.interviewId, 'interview-999');
    assert.equal(aiLog.obj.latencyMs, 348);
    assert.equal(aiLog.obj.promptTokens, 210);
    assert.equal(aiLog.obj.completionTokens, 95);
    assert.equal(aiLog.obj.totalTokens, 305);

    assert.equal(errLog.obj.interviewId, 'interview-999');
    assert.equal(errLog.obj.errorCode, 'AI_PARSE_ERROR');
    // Sensitive keys must never appear in serialized log lines
    assert.equal(errLog.line.includes('CANDIDATE_SECRET_ANSWER'), false);
    assert.equal(errLog.line.includes('CANDIDATE_PRIVATE_RESUME'), false);
    assert.equal(errLog.line.includes('CONFIDENTIAL_JD'), false);
    assert.equal(errLog.line.includes('SuperSecretPassword1'), false);
    assert.equal(errLog.line.includes('sk-secret1234567890'), false);
    assert.equal(errLog.line.includes('my.jwt.token'), false);
    assert.equal(errLog.line.includes('AIzaSecretKey123456789'), false);
    assert.ok(errLog.line.includes('[REDACTED]'));
  });
});
