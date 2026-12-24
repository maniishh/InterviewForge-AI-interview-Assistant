// backend/middleware/rateLimiter.js
'use strict';

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const env = require('../config/env');

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * Rate-limit key per authenticated user ID so shared IPs (e.g. offices/campuses)
 * do not exhaust another user's AI quota, falling back to normalized client IP.
 */
const userKeyGenerator = (req) => {
  if (req.user?._id) {
    return `user:${req.user._id.toString()}`;
  }
  return ipKeyGenerator(req.ip);
};

const createLimiter = ({ windowMs = FIFTEEN_MINUTES_MS, max, message, perUser = false }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.IS_TEST,
    ...(perUser ? { keyGenerator: userKeyGenerator } : {}),
    message: {
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message,
        details: null,
      },
    },
  });

const generalLimiter = createLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many requests from this IP. Please wait 15 minutes.',
});

const authLimiter = createLimiter({
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes.',
});

const startInterviewLimiter = createLimiter({
  max: 10,
  perUser: true,
  message: 'Too many interviews started. Please wait 15 minutes before starting another.',
});

const submitAnswerLimiter = createLimiter({
  max: 50,
  perUser: true,
  message: 'Too many answer submissions. Please wait 15 minutes before submitting more.',
});

const roadmapLimiter = createLimiter({
  max: 10,
  perUser: true,
  message: 'Roadmap generation limit reached. Please wait 15 minutes and try again.',
});

const aiLimiter = submitAnswerLimiter;

module.exports = {
  generalLimiter,
  authLimiter,
  aiLimiter,
  startInterviewLimiter,
  submitAnswerLimiter,
  roadmapLimiter,
};
