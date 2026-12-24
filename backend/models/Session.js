'use strict';

const mongoose = require('mongoose');

const codingTestCaseSchema = new mongoose.Schema({
  stdin:          { type: String, default: '' },
  expectedOutput: { type: String, required: true },
  explanation:    { type: String, trim: true },
  isHidden:       { type: Boolean, default: false },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  text:             { type: String, required: true, trim: true },
  type:             { type: String, enum: ['technical', 'behavioral', 'system-design'], required: true },
  category:         { type: String, trim: true },
  orderIndex:       { type: Number, required: true },
  difficulty:       { type: String, enum: ['easy', 'medium', 'hard'] },
  isCodingQuestion: { type: Boolean, default: false },
  codingMeta: {
    title:        { type: String, trim: true },
    inputFormat:  { type: String, trim: true },
    outputFormat: { type: String, trim: true },
    constraints:  { type: String, trim: true },
    starterCode: {
      javascript: { type: String },
      python:     { type: String },
      java:       { type: String },
    },
    testCases: [codingTestCaseSchema],
  },
}, { _id: false });

const voiceMetricsSchema = new mongoose.Schema({
  wordsPerMinute:  { type: Number, min: 0 },
  fillerWordCount: { type: Number, min: 0 },
  longPauses:      { type: Number, min: 0 },
  durationSeconds: { type: Number, min: 0 },
}, { _id: false });

const answerSchema = new mongoose.Schema({
  text: { type: String, default: '', trim: true },
  questionIndex: { type: Number, required: true },
  submittedAt: { type: Date, default: Date.now },
  timeTakenSeconds: { type: Number },
  inputMode: { type: String, enum: ['text', 'voice', 'code'] },
  voiceMetrics: voiceMetricsSchema,
}, { _id: false });

const evaluationSchema = new mongoose.Schema({
  technicalScore: {
    type: Number,
    min: 0,
    max: 10,
  },

  communicationScore: {
    type: Number,
    min: 0,
    max: 10,
  },

  depthScore: {
    type: Number,
    min: 0,
    max: 10,
  },

  overallScore: {
    type: Number,
    min: 0,
    max: 10,
  },

  feedback: {
    type: String,
  },

  strengths: {
    type: String,
  },

  improvements: {
    type: String,
  },

  suggestedAnswer: {
    type: String,
  },

  questionIndex: {
    type: Number,
    required: true,
  },

  evaluatedAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

// ── FOLLOW-UP SUBDOCUMENT ───────────────────────────────────────────────────
const followUpSchema = new mongoose.Schema({
  questionIndex: { type: Number, required: true },
  questionText:  { type: String, required: true, trim: true },
  answerText:    { type: String, default: '', trim: true },
  inputMode:     { type: String, enum: ['text', 'voice'] },
  voiceMetrics:  voiceMetricsSchema,
  evaluation:    evaluationSchema,
  createdAt:     { type: Date, default: Date.now },
  answeredAt:    { type: Date },
}, { _id: false });

// ── CODE SUBMISSION SUBDOCUMENT ─────────────────────────────────────────────
const codeSubmissionSchema = new mongoose.Schema({
  questionIndex: { type: Number, required: true },
  language:      { type: String, required: true },
  code:          { type: String, required: true },
  testsPassed:   { type: Number },
  testsTotal:    { type: Number },
  evaluation:    evaluationSchema,
  submittedAt:   { type: Date, default: Date.now },
}, { _id: false });

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    company: { type: String, required: true, trim: true, maxlength: 100 },
    jobRole: { type: String, required: true, trim: true, maxlength: 100 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },

    status: {
      type: String,
      enum: ['in-progress', 'completed', 'abandoned'],
      default: 'in-progress',
    },

    questions: [questionSchema],
    answers: [answerSchema],
    evaluations: [evaluationSchema],
    followUps: [followUpSchema],

    overallScore: { type: Number, min: 0, max: 10 },
    avgTechnicalScore: { type: Number, min: 0, max: 10 },
    avgCommunicationScore: { type: Number, min: 0, max: 10 },
    avgDepthScore: { type: Number, min: 0, max: 10 },

    weakTopics: {
  type:    [String],
  default: [],
    },
    strongTopics: {
  type:    [String],
  default: [],
  // Topics where user scored >= 7.0 — stored same reason as weakTopics
},

storedDurationMinutes: {
  type: Number,
},

questionTypeCount: {
  technical:    { type: Number, default: 0 },
  behavioral:   { type: Number, default: 0 },
  systemDesign: { type: Number, default: 0 },
},

    // ── ADAPTIVE ENGINE FIELDS ───────────────────────────────────────────────
    mode: {
      type:    String,
      enum:    ['static', 'adaptive'],
      default: 'static',
    },

    totalQuestions: {
      type:    Number,
      default: 5,
    },

    currentDifficulty: {
      type:    String,
      enum:    ['easy', 'medium', 'hard'],
      default: 'medium',
    },

    difficultyHistory: [{
      questionIndex: { type: Number },
      from:          { type: String },
      to:            { type: String },
      reason:        { type: String },
    }],

    // ── CODING SANDBOX ───────────────────────────────────────────────────────
    codeSubmissions: [codeSubmissionSchema],

    // ── LIVE VOICE INTERVIEW ─────────────────────────────────────────────────
    liveVoice: {
      type:    Boolean,
      default: false,
    },
    liveTranscript: [{
      speaker:   { type: String, enum: ['ai', 'user'], required: true },
      text:      { type: String, required: true, trim: true },
      timestamp: { type: Date, default: Date.now },
    }],

    // ── PERSONALISATION CONTEXT (extracted plain text only, never PDF files) ─
    resumeContext: {
      type:      String,
      maxlength: 4000,
      select:    false,
    },
    jobDescription: {
      type:      String,
      maxlength: 5500,
      select:    false,
    },

    startedAt:  { type: Date, default: Date.now },
    completedAt: { type: Date },
  },

  
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

sessionSchema.index({ userId: 1, status: 1, createdAt: -1 });
sessionSchema.index({ userId: 1, weakTopics:   1 });
sessionSchema.index({ userId: 1, strongTopics: 1 });

sessionSchema.virtual('durationMinutes').get(function () {
  if (!this.completedAt || !this.startedAt) return null;
  return Math.round((this.completedAt - this.startedAt) / 60000);
});


module.exports = mongoose.model('Session', sessionSchema);