'use strict';

const express = require('express');
const router = express.Router();

const interviewController = require('../controllers/interviewController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { uploadResumePdf } = require('../middleware/uploadMiddleware');
const {
  startInterviewLimiter,
  submitAnswerLimiter,
} = require('../middleware/rateLimiter');
const {
  startInterviewSchema,
  submitAnswerSchema,
  submitFollowUpSchema,
  runCodeSchema,
  submitCodeSchema,
  completeLiveVoiceSchema,
} = require('../validators/interviewValidator');

router.use(protect);

router.post(
  '/start',
  startInterviewLimiter,
  uploadResumePdf,
  validate(startInterviewSchema),
  interviewController.startInterview
);

router.post(
  '/:id/submit',
  submitAnswerLimiter,
  validate(submitAnswerSchema),
  interviewController.submitAnswer
);

router.post(
  '/:id/follow-up',
  submitAnswerLimiter,
  validate(submitFollowUpSchema),
  interviewController.submitFollowUp
);

router.post(
  '/:id/next-question',
  submitAnswerLimiter,
  interviewController.generateNextQuestion
);

router.post(
  '/:id/code/run',
  submitAnswerLimiter,
  validate(runCodeSchema),
  interviewController.runCode
);

router.post(
  '/:id/code/submit',
  submitAnswerLimiter,
  validate(submitCodeSchema),
  interviewController.submitCode
);

router.post(
  '/:id/live/token',
  submitAnswerLimiter,
  interviewController.issueLiveVoiceToken
);

router.post(
  '/:id/live/complete',
  submitAnswerLimiter,
  validate(completeLiveVoiceSchema),
  interviewController.completeLiveVoice
);

router.post(
  '/:id/complete',
  interviewController.completeInterview
);

router.get(
  '/:id',
  interviewController.getSession
);

module.exports = router;