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

  _normalizeCodingQuestionEntry(q, index, difficulty) {
    if (!q || typeof q !== 'object') {
      throw AppError.internal(`AI returned an invalid coding problem at position ${index + 1}`);
    }

    const text = this._safeString(q.text);
    if (!text) {
      throw AppError.internal(`AI returned empty problem description for coding question ${index + 1}`);
    }

    const rawCases = Array.isArray(q.testCases) ? q.testCases : [];
    const testCases = rawCases
      .filter((tc) => tc && tc.expectedOutput !== undefined && tc.expectedOutput !== null)
      .map((tc, tcIdx) => ({
        stdin: String(tc.stdin ?? ''),
        expectedOutput: String(tc.expectedOutput).trim(),
        explanation: this._safeString(tc.explanation),
        isHidden: typeof tc.isHidden === 'boolean' ? tc.isHidden : tcIdx >= 2,
      }))
      .filter((tc) => tc.expectedOutput.length > 0);

    if (testCases.length === 0) {
      throw AppError.internal(`Coding problem ${index + 1} did not include valid test cases`);
    }

    const defaultStarters = {
      javascript: "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\nfunction solve(rawInput) {\n  // Write your solution here\n  return '';\n}\n\nconsole.log(solve(input));",
      python: "import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    # Write your solution here\n    pass\n\nif __name__ == '__main__':\n    solve()",
      java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}",
    };

    const rawStarter = q.starterCode && typeof q.starterCode === 'object' ? q.starterCode : {};

    return {
      text,
      type: 'technical',
      category: this._safeString(q.category, 'Coding Challenge'),
      orderIndex:
        typeof q.orderIndex === 'number' && Number.isFinite(q.orderIndex)
          ? q.orderIndex
          : index,
      ...(difficulty ? { difficulty } : {}),
      isCodingQuestion: true,
      codingMeta: {
        title: this._safeString(q.title, `Coding Problem ${index + 1}`),
        inputFormat: this._safeString(q.inputFormat),
        outputFormat: this._safeString(q.outputFormat),
        constraints: this._safeString(q.constraints),
        starterCode: {
          javascript: this._safeString(rawStarter.javascript, defaultStarters.javascript),
          python: this._safeString(rawStarter.python, defaultStarters.python),
          java: this._safeString(rawStarter.java, defaultStarters.java),
        },
        testCases,
      },
    };
  },

  parseCodingQuestions(rawText, { difficulty } = {}) {
    const parsed = this.extractJSON(rawText);
    const list = Array.isArray(parsed) ? parsed : parsed?.questions;

    if (!Array.isArray(list) || list.length === 0) {
      throw AppError.internal('AI did not return a valid coding questions array');
    }

    return list.map((q, idx) => this._normalizeCodingQuestionEntry(q, idx, difficulty));
  },

  parseSingleCodingQuestion(rawText, { orderIndex = 0, difficulty } = {}) {
    const parsed = this.extractJSON(rawText);
    const candidate = Array.isArray(parsed)
      ? parsed[0]
      : Array.isArray(parsed?.questions)
      ? parsed.questions[0]
      : parsed?.question && typeof parsed.question === 'object'
      ? parsed.question
      : parsed;

    const normalized = this._normalizeCodingQuestionEntry(candidate, orderIndex, difficulty);
    return {
      ...normalized,
      orderIndex,
    };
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
