'use strict';

const env = require('../config/env');
const AppError = require('../utils/AppError');

const SUPPORTED_LANGUAGES = {
  javascript: { id: 63, label: 'JavaScript (Node.js)', monacoId: 'javascript' },
  python:     { id: 71, label: 'Python 3',             monacoId: 'python' },
  java:       { id: 62, label: 'Java (OpenJDK)',       monacoId: 'java' },
};

const POLL_MAX_ATTEMPTS = 8;
const POLL_DELAY_MS = 800;
const REQUEST_TIMEOUT_MS = 15000;

const encodeBase64 = (text = '') =>
  Buffer.from(String(text), 'utf8').toString('base64');

const decodeBase64 = (b64) => {
  if (!b64 || typeof b64 !== 'string') return '';
  return Buffer.from(b64, 'base64').toString('utf8');
};

const normalizeOutput = (text = '') =>
  String(text)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Judge0Service {
  getSupportedLanguages() {
    return Object.entries(SUPPORTED_LANGUAGES).map(([key, val]) => ({
      key,
      id: val.id,
      label: val.label,
      monacoId: val.monacoId,
    }));
  }

  getLanguageConfig(language) {
    const key = typeof language === 'string' ? language.trim().toLowerCase() : '';
    const config = SUPPORTED_LANGUAGES[key];
    if (!config) {
      throw AppError.badRequest(
        `Unsupported language "${language}". Supported languages: ${Object.keys(SUPPORTED_LANGUAGES).join(', ')}`
      );
    }
    return { key, ...config };
  }

  _buildHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const apiUrl = (env.JUDGE0_API_URL || '').trim();
    const apiKey = (env.JUDGE0_API_KEY || '').trim();
    const apiHost = (env.JUDGE0_API_HOST || '').trim();

    if (apiKey) {
      if (apiUrl.includes('rapidapi.com') || apiHost) {
        headers['X-RapidAPI-Key'] = apiKey;
        headers['X-RapidAPI-Host'] = apiHost || 'judge0-ce.p.rapidapi.com';
      } else {
        headers['X-Auth-Token'] = apiKey;
      }
    }

    return headers;
  }

  _getBaseUrl() {
    const url = (env.JUDGE0_API_URL || 'https://ce.judge0.com').trim().replace(/\/+$/, '');
    if (!url) {
      throw AppError.internal('Judge0 API URL is not configured on the backend');
    }
    return url;
  }

  async _judge0Request(path, options = {}) {
    const url = `${this._getBaseUrl()}${path}`;
    const headers = this._buildHeaders();

    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        throw new AppError(
          'Code execution timed out while contacting Judge0.',
          504,
          'JUDGE0_TIMEOUT'
        );
      }
      throw new AppError(
        `Unable to reach Judge0 code execution service: ${err.message}`,
        503,
        'JUDGE0_UNAVAILABLE'
      );
    }

    if (response.status === 429) {
      throw AppError.tooMany(
        'Judge0 execution rate limit reached. Please wait a moment and try again.'
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        'Judge0 API authentication failed. Configure JUDGE0_API_KEY on the backend.',
        502,
        'JUDGE0_AUTH_ERROR'
      );
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new AppError(
        `Judge0 service returned status ${response.status}${errorText ? `: ${errorText.slice(0, 200)}` : ''}`,
        502,
        'JUDGE0_ERROR'
      );
    }

    return response.json();
  }

  /**
   * Executes a single test case on remote Judge0 (never executes user code locally).
   */
  async executeTestCase({ language, code, testCase, index }) {
    const lang = this.getLanguageConfig(language);
    const stdin = String(testCase.stdin ?? '');
    const expectedOutput = String(testCase.expectedOutput ?? '');

    let submission = await this._judge0Request('/submissions?base64_encoded=true&wait=true', {
      method: 'POST',
      body: JSON.stringify({
        language_id: lang.id,
        source_code: encodeBase64(code),
        stdin: encodeBase64(stdin),
        expected_output: encodeBase64(expectedOutput),
      }),
    });

    // Fallback polling if Judge0 queued asynchronously or returned token only
    let attempts = 0;
    while (
      submission?.token &&
      (!submission.status || submission.status.id <= 2) &&
      attempts < POLL_MAX_ATTEMPTS
    ) {
      await delay(POLL_DELAY_MS);
      submission = await this._judge0Request(
        `/submissions/${encodeURIComponent(submission.token)}?base64_encoded=true`,
        { method: 'GET' }
      );
      attempts++;
    }

    const statusId = submission?.status?.id || 0;
    const statusDesc = submission?.status?.description || 'Unknown';
    const stdout = decodeBase64(submission?.stdout);
    const stderr = decodeBase64(submission?.stderr);
    const compileOutput = decodeBase64(submission?.compile_output);
    const message = decodeBase64(submission?.message);

    const normalizedActual = normalizeOutput(stdout);
    const normalizedExpected = normalizeOutput(expectedOutput);

    // Judge0 status id 3 = Accepted, id 4 = Wrong Answer (check normalized whitespace tolerance)
    const passed =
      statusId === 3 ||
      (statusId === 4 && normalizedActual === normalizedExpected);

    const isHidden = Boolean(testCase.isHidden);

    return {
      index,
      isHidden,
      passed,
      status: passed ? 'Accepted' : statusDesc,
      statusId,
      stdin: isHidden ? '[Hidden]' : stdin,
      expectedOutput: isHidden ? '[Hidden]' : expectedOutput,
      actualOutput: isHidden ? (passed ? '[Hidden]' : 'Mismatch on hidden test case') : stdout.trimEnd(),
      stderr: stderr.trim(),
      compileOutput: compileOutput.trim(),
      message: message.trim(),
      time: submission?.time ?? null,
      memory: submission?.memory ?? null,
    };
  }

  async runTestCases({ language, code, testCases = [] }) {
    this.getLanguageConfig(language);

    if (!code || typeof code !== 'string' || !code.trim()) {
      throw AppError.badRequest('Code cannot be empty');
    }

    if (!Array.isArray(testCases) || testCases.length === 0) {
      throw AppError.badRequest('No test cases available for this coding problem');
    }

    const results = [];
    for (let i = 0; i < testCases.length; i++) {
      const result = await this.executeTestCase({
        language,
        code,
        testCase: testCases[i],
        index: i,
      });
      results.push(result);
    }

    const testsPassed = results.filter((r) => r.passed).length;

    return {
      language: this.getLanguageConfig(language).key,
      testsPassed,
      testsTotal: results.length,
      results,
    };
  }
}

module.exports = new Judge0Service();
