'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');

const interviewContextStorage = new AsyncLocalStorage();

const SAFE_TOKEN_KEYS = new Set([
  'promptTokens',
  'completionTokens',
  'totalTokens',
  'tokenUsage',
  'errorCode',
  'statusCode',
]);

const SENSITIVE_KEY_REGEX =
  /^(?:answer|answertext|answers|resume|resumecontext|resumetext|jobdescription|transcript|livetranscript|code|sourcecode|stdin|expectedoutput|actualoutput|password|passwordhash|currentpassword|newpassword|token|accesstoken|refreshtoken|secret|jwtsecret|apikey|geminiapikey|openaiapikey|authorization|cookie|prompt|messages|contents|systeminstruction)$/i;

const sanitizeStringSecrets = (str = '') => {
  if (typeof str !== 'string') return '';
  return str
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\b(?:sk-|AIza|ek_|auth_tokens\/)[A-Za-z0-9_-]{8,}/g, '[REDACTED]')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s'"]+/gi, 'mongodb://[REDACTED]');
};

const sanitizeForLog = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (depth > 5) return '[TRUNCATED]';

  if (typeof value === 'string') {
    return sanitizeStringSecrets(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => sanitizeForLog(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (!SAFE_TOKEN_KEYS.has(k) && SENSITIVE_KEY_REGEX.test(k)) {
        continue; // Drop answers, resumes, transcripts, and secrets from logs
      }
      if (v !== undefined) {
        out[k] = sanitizeForLog(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
};

const emit = (level, event, payload = {}, sink = null) => {
  const ctx = interviewContextStorage.getStore() || {};
  const entry = sanitizeForLog({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(ctx.interviewId ? { interviewId: ctx.interviewId } : {}),
    ...(ctx.userId ? { userId: ctx.userId } : {}),
    ...payload,
  });

  const line = JSON.stringify(entry);
  if (typeof sink === 'function') {
    sink(line, entry);
    return entry;
  }

  if (process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_LOGS !== 'true') {
    return entry;
  }

  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
  return entry;
};

const runWithInterviewContext = (initialCtx, fn) => {
  const store = {
    interviewId: initialCtx.interviewId || null,
    userId: initialCtx.userId || null,
    operation: initialCtx.operation || null,
    aiCalls: 0,
    aiLatencyMs: 0,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    aiErrors: 0,
  };
  return interviewContextStorage.run(store, fn);
};

const getInterviewContext = () => interviewContextStorage.getStore() || null;

const updateInterviewContext = (patch = {}) => {
  const store = interviewContextStorage.getStore();
  if (!store) return;
  if (patch.interviewId) store.interviewId = String(patch.interviewId);
  if (patch.userId) store.userId = String(patch.userId);
  if (patch.operation) store.operation = patch.operation;
};

const recordAiCallMetrics = (
  {
    operation,
    provider,
    model,
    latencyMs = 0,
    promptTokens = 0,
    completionTokens = 0,
    totalTokens = 0,
    success = true,
    errorCode,
    errorMessage,
  },
  sink = null
) => {
  const store = interviewContextStorage.getStore();
  if (store) {
    store.aiCalls += 1;
    store.aiLatencyMs += Math.max(0, Math.round(latencyMs));
    store.promptTokens += promptTokens || 0;
    store.completionTokens += completionTokens || 0;
    store.totalTokens += totalTokens || (promptTokens || 0) + (completionTokens || 0);
    if (!success) {
      store.aiErrors += 1;
    }
  }

  return emit(
    success ? 'info' : 'error',
    'ai_call',
    {
      operation: operation || store?.operation || 'unknown',
      provider,
      model,
      latencyMs: Math.max(0, Math.round(latencyMs)),
      promptTokens: promptTokens || 0,
      completionTokens: completionTokens || 0,
      totalTokens: totalTokens || (promptTokens || 0) + (completionTokens || 0),
      success,
      ...(errorCode ? { errorCode } : {}),
      ...(errorMessage ? { errorMessage: sanitizeStringSecrets(errorMessage) } : {}),
    },
    sink
  );
};

const structuredRequestLogger = (req, res, next) => {
  const startMs = Date.now();
  const initialCtx = {
    interviewId: req.params?.id || null,
    userId: req.user?._id ? req.user._id.toString() : null,
    operation: null,
  };

  runWithInterviewContext(initialCtx, () => {
    const store = getInterviewContext();

    res.on('finish', () => {
      const ctxUserId = store?.userId || (req.user?._id ? req.user._id.toString() : null);
      const ctxInterviewId = store?.interviewId || req.params?.id || null;
      const statusCode = res.statusCode;
      const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
      const cleanPath = (req.originalUrl || req.url || '').split('?')[0];

      emit(level, ctxInterviewId || cleanPath.includes('/interviews') ? 'interview_request' : 'http_request', {
        method: req.method,
        path: cleanPath,
        statusCode,
        latencyMs: Math.max(0, Date.now() - startMs),
        ...(ctxInterviewId ? { interviewId: ctxInterviewId } : {}),
        ...(ctxUserId ? { userId: ctxUserId } : {}),
        ...(store?.aiCalls > 0
          ? {
              aiCalls: store.aiCalls,
              aiLatencyMs: store.aiLatencyMs,
              tokenUsage: {
                promptTokens: store.promptTokens,
                completionTokens: store.completionTokens,
                totalTokens: store.totalTokens,
              },
            }
          : {}),
        ...(store?.aiErrors > 0 ? { aiErrors: store.aiErrors } : {}),
        ...(res.locals?.errorCode ? { errorCode: res.locals.errorCode } : {}),
      });
    });

    next();
  });
};

module.exports = {
  sanitizeStringSecrets,
  sanitizeForLog,
  emit,
  runWithInterviewContext,
  getInterviewContext,
  updateInterviewContext,
  recordAiCallMetrics,
  structuredRequestLogger,
};
