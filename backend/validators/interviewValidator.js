'use strict';

const Joi = require('joi');

const startInterviewSchema = Joi.object({
  company: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Company name must be at least 2 characters',
      'string.max': 'Company name cannot exceed 100 characters',
      'any.required': 'Company name is required',
      'string.empty': 'Company name cannot be empty',
    }),

  jobRole: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Job role must be at least 2 characters',
      'string.max': 'Job role cannot exceed 100 characters',
      'any.required': 'Job role is required',
      'string.empty': 'Job role cannot be empty',
    }),

  difficulty: Joi.string()
    .valid('easy', 'medium', 'hard')
    .default('medium')
    .messages({
      'any.only': 'Difficulty must be easy, medium, or hard',
    }),

  questionCount: Joi.number()
    .integer()
    .min(3)
    .max(10)
    .default(5)
    .messages({
      'number.min': 'Minimum 3 questions required',
      'number.max': 'Maximum 10 questions allowed',
    }),

  mode: Joi.string()
    .valid('static', 'adaptive')
    .default('static')
    .messages({
      'any.only': 'Mode must be static or adaptive',
    }),

  includeCoding: Joi.boolean()
    .default(false),

  liveVoice: Joi.boolean()
    .default(false),

  jobDescription: Joi.string()
    .max(5000)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Job description cannot exceed 5000 characters',
    }),
});

const submitAnswerSchema = Joi.object({
  questionIndex: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      'number.min': 'Question index must be 0 or greater',
      'any.required': 'Question index is required',
    }),

  answerText: Joi.string()
    .trim()
    .min(1)
    .max(5000)
    .required()
    .messages({
      'string.min': 'Answer cannot be empty',
      'string.max': 'Answer cannot exceed 5000 characters',
      'any.required': 'Answer text is required',
    }),

  timeTakenSeconds: Joi.number()
    .integer()
    .min(0)
    .max(86400)
    .optional()
    .messages({
      'number.min': 'Time taken cannot be negative',
      'number.max': 'Time taken exceeds maximum allowed duration',
    }),

  inputMode: Joi.string()
    .valid('text', 'voice')
    .default('text'),

  voiceMetrics: Joi.object({
    durationSeconds: Joi.number().min(0).max(86400).default(0),
    longPauses:      Joi.number().integer().min(0).max(1000).default(0),
    wordsPerMinute:  Joi.number().min(0).max(1000).optional(),
    fillerWordCount: Joi.number().integer().min(0).max(5000).optional(),
  }).optional(),
});

const submitFollowUpSchema = submitAnswerSchema;

const runCodeSchema = Joi.object({
  questionIndex: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      'number.min': 'Question index must be 0 or greater',
      'any.required': 'Question index is required',
    }),

  language: Joi.string()
    .valid('javascript', 'python', 'java')
    .required()
    .messages({
      'any.only': 'Language must be javascript, python, or java',
      'any.required': 'Programming language is required',
    }),

  code: Joi.string()
    .min(1)
    .max(50000)
    .custom((val, helpers) => {
      if (!val || val.trim().length === 0) {
        return helpers.error('string.empty');
      }
      return val;
    })
    .required()
    .messages({
      'string.min': 'Code cannot be empty',
      'string.max': 'Code cannot exceed 50000 characters',
      'string.empty': 'Code cannot be empty',
      'any.required': 'Code is required',
    }),
});

const submitCodeSchema = runCodeSchema.keys({
  timeTakenSeconds: Joi.number()
    .integer()
    .min(0)
    .max(86400)
    .optional()
    .messages({
      'number.min': 'Time taken cannot be negative',
      'number.max': 'Time taken exceeds maximum allowed duration',
    }),

  inputMode: Joi.string()
    .valid('text', 'voice')
    .default('text'),

  voiceMetrics: Joi.object({
    durationSeconds: Joi.number().min(0).max(86400).default(0),
    longPauses:      Joi.number().integer().min(0).max(1000).default(0),
    wordsPerMinute:  Joi.number().min(0).max(1000).optional(),
    fillerWordCount: Joi.number().integer().min(0).max(5000).optional(),
  }).optional(),
});

const completeLiveVoiceSchema = Joi.object({
  transcript: Joi.array()
    .items(
      Joi.object({
        speaker: Joi.string().valid('ai', 'user').required(),
        text: Joi.string().trim().min(1).max(10000).required(),
        timestamp: Joi.date().iso().optional(),
      })
    )
    .max(500)
    .required()
    .messages({
      'any.required': 'Transcript is required',
    }),

  durationSeconds: Joi.number()
    .min(0)
    .max(3600)
    .default(0),
});

module.exports = {
  startInterviewSchema,
  submitAnswerSchema,
  submitFollowUpSchema,
  runCodeSchema,
  submitCodeSchema,
  completeLiveVoiceSchema,
};