// backend/services/aiService.js
'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');

const env            = require('../config/env');
const promptBuilder  = require('../utils/promptBuilder');
const responseParser = require('../utils/responseParser');
const AppError       = require('../utils/AppError');

const NON_RETRYABLE_STATUS_CODES = new Set([400, 401, 403, 429]);

class AIService {
  constructor() {
    if (env.AI_PROVIDER === 'gemini') {
      this.gemini   = new GoogleGenerativeAI(env.GEMINI_API_KEY);
      this.provider = 'gemini';
    } else if (env.AI_PROVIDER === 'openai') {
      const OpenAI  = require('openai');
      this.openai   = new OpenAI({ apiKey: env.OPENAI_API_KEY });
      this.provider = 'openai';
    } else {
      throw new Error(`Unknown AI_PROVIDER: ${env.AI_PROVIDER}`);
    }
    console.log(`✅  AI Service initialised with provider: ${this.provider}`);
  }

  async callGemini(messages, options = {}) {
    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const model = this.gemini.getGenerativeModel({
          model: 'gemini-2.5-flash',
          generationConfig: {
            temperature:      options.temperature ?? 0.7,
            maxOutputTokens:  options.max_tokens  ?? 2000,
            responseMimeType: 'application/json',
          },
        });

        const prompt = messages
          .map(m => `${m.role.toUpperCase()}:\n${m.content}`)
          .join('\n\n');

        const result   = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
      } catch (error) {
        const isRateLimit =
          error.status === 429 ||
          error.message?.includes('429') ||
          error.message?.includes('quota') ||
          error.message?.includes('rate');

        if (isRateLimit && attempt < maxRetries - 1) {
          const delayMs = Math.min(1000 * Math.pow(2, attempt) + Math.floor(Math.random() * 500), 5000);
          console.warn(`⚠️  Gemini rate limit hit. Retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})...`);
          await new Promise(r => setTimeout(r, delayMs));
          continue;
        }

        if (isRateLimit) {
          throw AppError.tooMany('AI rate limit reached. Please wait 1 minute and try again.');
        }

        if (error.status === 400) throw AppError.badRequest(`Gemini error: ${error.message}`);
        if (error.status === 403) throw AppError.unauthorized('Invalid Gemini API key.');
        throw AppError.internal(`Gemini error: ${error.message}`);
      }
    }
  }

  async callOpenAI(messages, options = {}) {
    try {
      const response = await this.openai.chat.completions.create({
        model:           'gpt-4o-mini',
        messages,
        temperature:     options.temperature ?? 0.7,
        max_tokens:      options.max_tokens  ?? 2000,
        response_format: { type: 'json_object' },
      });
      return response.choices[0].message.content;
    } catch (error) {
      if (error.status === 401) throw AppError.unauthorized('Invalid OpenAI API key.');
      if (error.status === 429) throw AppError.tooMany('OpenAI rate limit exceeded.');
      throw AppError.internal(`OpenAI error: ${error.message}`);
    }
  }

  async call(messages, options = {}) {
    if (this.provider === 'gemini') return this.callGemini(messages, options);
    return this.callOpenAI(messages, options);
  }

  /**
   * Executes an AI generation/evaluation task and retries once on failure
   * (skipping non-retryable auth/rate-limit/bad-request errors), then throws a clear AppError.
   */
  async executeWithRetry(actionLabel, operation) {
    let lastError;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await operation();
      } catch (err) {
        lastError = err;

        if (err instanceof AppError && NON_RETRYABLE_STATUS_CODES.has(err.statusCode)) {
          throw err;
        }

        if (attempt === 0) {
          console.warn(`⚠️  ${actionLabel} failed (${err.message}). Retrying once...`);
        }
      }
    }

    if (lastError instanceof AppError) {
      throw new AppError(
        `Failed to ${actionLabel}. ${lastError.message}`,
        lastError.statusCode || 500,
        lastError.code || 'INTERNAL_ERROR'
      );
    }

    throw AppError.internal(
      `Failed to ${actionLabel}: ${lastError?.message || 'Unexpected AI service error'}`
    );
  }

  async generateQuestions({ company, jobRole, difficulty, count = 5 }) {
    // MOCK MODE
    if (env.USE_AI_MOCK) {
      console.log('ℹ️   Using AI Mock questions (USE_AI_MOCK is active)');
      return [
        { text: `At ${company}, how would you design a distributed cache?`, type: 'system-design', category: 'Scalability',     orderIndex: 0 },
        { text: 'Explain HashMap vs TreeMap. When would you use each?',     type: 'technical',     category: 'Data Structures', orderIndex: 1 },
        { text: 'Tell me about a time you had to meet a tight deadline.',    type: 'behavioral',    category: 'Leadership',      orderIndex: 2 },
        { text: `Design a real-time notification system for ${company}.`,   type: 'system-design', category: 'System Design',   orderIndex: 3 },
        { text: 'What is the time complexity of quicksort?',                type: 'technical',     category: 'Algorithms',      orderIndex: 4 },
      ].slice(0, count);
    }

    // RAG MODE — retrieve real company questions as context
    let ragContext = '';
    if (env.USE_RAG) {
      try {
        console.log(`🔍  RAG: retrieving context for ${company} ${difficulty}...`);
        const ragService = require('../rag/ragService');
        const retrieved  = await ragService.retrieveContext({
          company, role: jobRole, difficulty, count: 10,
        });

        if (retrieved.length > 0) {
          ragContext = ragService.buildContextString(retrieved);
          console.log(`✅  RAG: retrieved ${retrieved.length} relevant questions`);
        } else {
          console.log('ℹ️   RAG: no matches found — using pure AI generation');
        }
      } catch (ragError) {
        console.warn(`⚠️   RAG failed: ${ragError.message} — continuing without context`);
      }
    }

    const messages = promptBuilder.buildQuestionsPrompt({
      company, jobRole, difficulty, count,
      ragContext,
    });

    return this.executeWithRetry('generate interview questions', async () => {
      const raw = await this.call(messages, { temperature: 0.7, max_tokens: 3000 });
      return responseParser.parseQuestions(raw);
    });
  }

  async evaluateAnswer({
    question,
    answer,
    company,
    jobRole,
  }) {
    // MOCK MODE
    if (env.USE_AI_MOCK) {
      console.log('ℹ️   Using AI Mock evaluation (USE_AI_MOCK is active)');
      return {
        technicalScore: 8,
        communicationScore: 8,
        depthScore: 7.5,
        overallScore: 7.8,
        feedback: `Solid answer demonstrating a strong grasp of the core concepts for this ${question.type || 'technical'} question.`,
        strengths: 'Clear explanation, structured communication, and accurate technical terminology.',
        improvements: 'Consider highlighting trade-offs, potential edge cases, and real-world production constraints.',
        suggestedAnswer: `A comprehensive answer at ${company} would start with the direct solution, discuss edge cases, and analyze time/space complexity trade-offs.`,
        evaluatedAt: new Date(),
      };
    }

    let referenceContext = '';
    if (env.USE_RAG) {
      try {
        console.log(`🔍  RAG: retrieving evaluation context for ${company}...`);
        const ragService = require('../rag/ragService');
        const retrieved = await ragService.retrieveContext({
          company,
          role: jobRole,
          type: question.type,
          count: 2,
          queryOverride: question.text,
        });

        if (retrieved.length > 0) {
          referenceContext = retrieved
            .map(q => `Question: ${q.questionText}\nReference Answer: ${q.sampleAnswer}`)
            .join('\n\n');
          console.log(`✅  RAG: retrieved ${retrieved.length} relevant context(s) for evaluation`);
        } else {
          console.log('ℹ️   RAG: no matches found — falling back to general evaluation');
        }
      } catch (ragError) {
        console.warn(`⚠️   RAG evaluation failed: ${ragError.message} — continuing without context`);
      }
    }

    const messages = promptBuilder.buildEvaluationPrompt({
      question,
      answer,
      company,
      jobRole,
      referenceContext,
    });

    return this.executeWithRetry('evaluate your answer', async () => {
      const raw = await this.call(messages, {
        temperature: 0.2,
        max_tokens: 2000,
      });
      return responseParser.parseEvaluation(raw);
    });
  }
}

module.exports = new AIService();
