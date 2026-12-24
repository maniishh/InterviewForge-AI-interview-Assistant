'use strict';

const AppError = require('./AppError');

const VALID_QUESTION_TYPES = ['technical', 'behavioral', 'system-design'];

const responseParser = {
  extractJSON(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      throw AppError.internal('AI returned empty or non-string response');
    }

    let text = rawText.trim();

    text = text
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();

    try {
      return JSON.parse(text);
    } catch (_) {
      // Fall through to extract inner JSON boundaries
    }

    const firstObj = text.indexOf('{');
    const firstArr = text.indexOf('[');

    let start = -1;
    let end = -1;

    if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
      start = firstObj;
      end = text.lastIndexOf('}');
    } else if (firstArr !== -1) {
      start = firstArr;
      end = text.lastIndexOf(']');
    }

    if (start === -1 || end === -1 || end < start) {
      throw AppError.internal('AI response did not contain a valid JSON object or array');
    }

    text = text.slice(start, end + 1);

    try {
      return JSON.parse(text);
    } catch (e) {
      throw AppError.internal(`AI returned malformed JSON: ${e.message}`);
    }
  },

  _normalizeQuestionEntry(q, index, difficulty) {
    if (!q || typeof q !== 'object') {
      throw AppError.internal(`AI returned an invalid question entry at position ${index + 1}`);
    }

    const text = typeof q.text === 'string' ? q.text.trim() : '';
    if (!text) {
      throw AppError.internal(`AI returned empty text for question ${index + 1}`);
    }

    const normalizedType =
      typeof q.type === 'string'
        ? q.type.trim().toLowerCase().replace(/[\s_]+/g, '-')
        : '';
    if (!VALID_QUESTION_TYPES.includes(normalizedType)) {
      throw AppError.internal(`AI returned an invalid question type for question ${index + 1}`);
    }

    const entry = {
      text,
      type: normalizedType,
      category:
        typeof q.category === 'string' && q.category.trim()
          ? q.category.trim()
          : 'General',
      orderIndex:
        typeof q.orderIndex === 'number' && Number.isFinite(q.orderIndex)
          ? q.orderIndex
          : index,
    };

    if (difficulty) {
      entry.difficulty = difficulty;
    }

    return entry;
  },

  parseQuestions(rawText) {
    const parsed = this.extractJSON(rawText);

    const questions = Array.isArray(parsed) ? parsed : parsed?.questions;

    if (!Array.isArray(questions) || questions.length === 0) {
      throw AppError.internal('AI did not return a valid questions array');
    }

    return questions.map((q, index) => this._normalizeQuestionEntry(q, index));
  },

  parseSingleQuestion(rawText, { orderIndex = 0, difficulty } = {}) {
    const parsed = this.extractJSON(rawText);

    const candidate = Array.isArray(parsed)
      ? parsed[0]
      : Array.isArray(parsed?.questions)
      ? parsed.questions[0]
      : parsed?.question && typeof parsed.question === 'object'
      ? parsed.question
      : parsed;

    const normalized = this._normalizeQuestionEntry(candidate, orderIndex, difficulty);
    return {
      ...normalized,
      orderIndex,
    };
  },

  parseEvaluation(rawText) {
    const parsed = this.extractJSON(rawText);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw AppError.internal('AI returned an invalid evaluation payload');
    }

    const parseScore = (value, fieldName) => {
      let num = NaN;

      if (typeof value === 'number') {
        num = value;
      } else if (typeof value === 'string') {
        const trimmed = value.trim();
        const match = trimmed.match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*10)?$/);
        if (match) {
          num = parseFloat(match[1]);
        }
      }

      if (!Number.isFinite(num) || num < 0 || num > 10) {
        throw AppError.internal(`AI evaluation returned an invalid or missing ${fieldName}`);
      }

      return Math.round(num * 10) / 10;
    };

    const technicalScore = parseScore(parsed.technicalScore, 'technicalScore');
    const communicationScore = parseScore(parsed.communicationScore, 'communicationScore');
    const depthScore = parseScore(parsed.depthScore, 'depthScore');

    const feedback = this._safeString(parsed.feedback);
    if (!feedback) {
      throw AppError.internal('AI evaluation did not include feedback');
    }

    const overallScore =
      Math.round(
        (technicalScore * 0.4 + communicationScore * 0.3 + depthScore * 0.3) * 10
      ) / 10;

    return {
      technicalScore,
      communicationScore,
      depthScore,
      overallScore,
      feedback,
      strengths: this._safeString(parsed.strengths),
      improvements: this._safeString(parsed.improvements),
      suggestedAnswer: this._safeString(parsed.suggestedAnswer),
      evaluatedAt: new Date(),
    };
  },

  parseFollowUp(rawText) {
    const parsed = this.extractJSON(rawText);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw AppError.internal('AI returned an invalid follow-up question payload');
    }

    const questionText = this._safeString(
      parsed.question ?? parsed.text ?? parsed.followUp
    );

    if (!questionText) {
      throw AppError.internal('AI did not return a valid follow-up question');
    }

    return questionText;
  },

  _safeString(val, fallback = '') {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (Array.isArray(val)) {
      const joined = val
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .join('\n');
      return joined || fallback;
    }
    return fallback;
  },
};

module.exports = responseParser;
