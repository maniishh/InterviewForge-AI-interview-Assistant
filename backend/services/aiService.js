// backend/services/aiService.js
'use strict';

const { GoogleGenAI } = require('@google/genai');

const env            = require('../config/env');
const promptBuilder  = require('../utils/promptBuilder');
const responseParser = require('../utils/responseParser');
const AppError       = require('../utils/AppError');
const logger         = require('../utils/logger');

const NON_RETRYABLE_STATUS_CODES = new Set([400, 401, 403, 429]);

class AIService {
  constructor() {
    if (env.AI_PROVIDER === 'gemini') {
      this.gemini   = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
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
    const systemParts = messages
      .filter(m => m.role === 'system' && m.content)
      .map(m => m.content);
    const systemInstruction = systemParts.length ? systemParts.join('\n\n') : undefined;

    const conversation = messages
      .filter(m => m.role !== 'system' && m.content)
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const contents =
      conversation.length === 1 && conversation[0].role === 'user'
        ? conversation[0].parts[0].text
        : conversation;

    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const startMs = Date.now();
      try {
        const response = await this.gemini.models.generateContent({
          model: env.GEMINI_MODEL,
          contents,
          config: {
            ...(systemInstruction ? { systemInstruction } : {}),
            temperature:      options.temperature ?? 0.7,
            maxOutputTokens:  options.max_tokens  ?? 2000,
            responseMimeType: 'application/json',
          },
        });

        const usage = response.usageMetadata || {};
        logger.recordAiCallMetrics({
          operation: options.operation,
          provider: 'gemini',
          model: env.GEMINI_MODEL,
          latencyMs: Date.now() - startMs,
          promptTokens: usage.promptTokenCount || 0,
          completionTokens: usage.candidatesTokenCount || 0,
          totalTokens: usage.totalTokenCount || 0,
          success: true,
        });

        return response.text;
      } catch (error) {
        const isRateLimit =
          error.status === 429 ||
          error.message?.includes('429') ||
          error.message?.includes('quota') ||
          error.message?.includes('rate');

        logger.recordAiCallMetrics({
          operation: options.operation,
          provider: 'gemini',
          model: env.GEMINI_MODEL,
          latencyMs: Date.now() - startMs,
          success: false,
          errorCode: isRateLimit ? 'RATE_LIMIT' : `HTTP_${error.status || 500}`,
          errorMessage: error.message,
        });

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
        if (error.status === 401 || error.status === 403) {
          throw AppError.unauthorized('Invalid Gemini API key.');
        }
        throw AppError.internal(`Gemini error: ${error.message}`);
      }
    }
  }

  async callOpenAI(messages, options = {}) {
    const startMs = Date.now();
    try {
      const response = await this.openai.chat.completions.create({
        model:           'gpt-4o-mini',
        messages,
        temperature:     options.temperature ?? 0.7,
        max_tokens:      options.max_tokens  ?? 2000,
        response_format: { type: 'json_object' },
      });
      const usage = response.usage || {};
      logger.recordAiCallMetrics({
        operation: options.operation,
        provider: 'openai',
        model: 'gpt-4o-mini',
        latencyMs: Date.now() - startMs,
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
        success: true,
      });
      return response.choices[0].message.content;
    } catch (error) {
      logger.recordAiCallMetrics({
        operation: options.operation,
        provider: 'openai',
        model: 'gpt-4o-mini',
        latencyMs: Date.now() - startMs,
        success: false,
        errorCode: `HTTP_${error.status || 500}`,
        errorMessage: error.message,
      });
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

  async generateQuestions({ company, jobRole, difficulty, count = 5, resumeText = '', jobDescription = '' }) {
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
      resumeText,
      jobDescription,
    });

    return this.executeWithRetry('generate interview questions', async () => {
      const raw = await this.call(messages, { temperature: 0.7, max_tokens: 3000, operation: 'generate_questions' });
      return responseParser.parseQuestions(raw);
    });
  }

  /**
   * Selects a balanced question type for the next adaptive step based on
   * target session quotas and questions already asked.
   */
  pickAdaptiveQuestionType(questionIndex, totalQuestions, previousQuestions = []) {
    const technicalTarget    = Math.ceil(totalQuestions * 0.5);
    const behavioralTarget   = Math.floor(totalQuestions * 0.3);
    const systemDesignTarget = Math.max(0, totalQuestions - technicalTarget - behavioralTarget);

    const asked = {
      technical: 0,
      behavioral: 0,
      'system-design': 0,
    };
    previousQuestions.forEach((q) => {
      if (q?.type && asked[q.type] !== undefined) asked[q.type]++;
    });

    const remaining = {
      technical: Math.max(0, technicalTarget - asked.technical),
      behavioral: Math.max(0, behavioralTarget - asked.behavioral),
      'system-design': Math.max(0, systemDesignTarget - asked['system-design']),
    };

    if (questionIndex === 0 && remaining.technical > 0) {
      return 'technical';
    }

    const cycle = ['behavioral', 'technical', 'system-design'];
    for (let offset = 0; offset < cycle.length; offset++) {
      const candidate = cycle[(questionIndex + offset) % cycle.length];
      if (remaining[candidate] > 0) {
        return candidate;
      }
    }

    return 'technical';
  }

  /**
   * Generates a single adaptive interview question at the current difficulty,
   * informed by RAG context and avoiding previous questions.
   */
  async generateSingleQuestion({
    company,
    jobRole,
    difficulty = 'medium',
    questionIndex = 0,
    totalQuestions = 5,
    previousQuestions = [],
    resumeText = '',
    jobDescription = '',
  }) {
    const questionType = this.pickAdaptiveQuestionType(
      questionIndex,
      totalQuestions,
      previousQuestions
    );

    if (env.USE_AI_MOCK) {
      console.log(`ℹ️   Using AI Mock adaptive question #${questionIndex + 1} (${difficulty} · ${questionType})`);
      const mockPool = {
        easy: {
          technical: [
            { text: `At ${company}, how would you detect duplicates in an array and analyze time/space trade-offs?`, category: 'Data Structures' },
            { text: 'Explain the difference between a stack and a queue with a practical backend example.', category: 'Fundamentals' },
            { text: 'How do HTTP status codes 400, 401, 403, and 404 differ in a REST API?', category: 'Web Fundamentals' },
          ],
          behavioral: [
            { text: `Tell me about a time you learned a new tool quickly to unblock a task for your team.`, category: 'Adaptability' },
            { text: 'Describe a bug you fixed recently and how you tracked down the root cause.', category: 'Ownership' },
          ],
          'system-design': [
            { text: `Design a simple REST API and database schema for a ${company} task tracker.`, category: 'API Design' },
          ],
        },
        medium: {
          technical: [
            { text: 'Explain HashMap vs balanced BST trade-offs, collision handling, and resizing behavior.', category: 'Data Structures' },
            { text: 'How would you implement an LRU cache with O(1) get and put operations?', category: 'Algorithms' },
            { text: 'How do database indexes speed up reads and what write amplification trade-offs do they introduce?', category: 'Databases' },
          ],
          behavioral: [
            { text: `Tell me about a time you disagreed with a technical decision on a project and how you resolved it.`, category: 'Collaboration' },
            { text: 'Describe a situation where you had to deliver under a tight deadline while preserving code quality.', category: 'Leadership' },
          ],
          'system-design': [
            { text: `Design a distributed rate limiter for ${company}'s public API gateway.`, category: 'System Design' },
            { text: `Design a reliable notification service for ${company} supporting retries and user preferences.`, category: 'System Design' },
          ],
        },
        hard: {
          technical: [
            { text: `At ${company} scale, how would you design a lock-free or sharded concurrent cache avoiding hot-key contention?`, category: 'Concurrency' },
            { text: 'Explain Raft consensus, split-brain prevention, and linearizable reads in distributed storage.', category: 'Distributed Systems' },
            { text: 'How would you diagnose and eliminate tail-latency spikes caused by GC pauses and connection-pool exhaustion?', category: 'Performance' },
          ],
          behavioral: [
            { text: `Tell me about a high-stakes production outage or architectural ambiguity you led through to resolution at scale.`, category: 'Executive Ownership' },
            { text: 'Describe how you drove alignment across multiple teams with conflicting technical priorities.', category: 'Staff Leadership' },
          ],
          'system-design': [
            { text: `Design a globally replicated multi-region feed and caching architecture for ${company} with strict SLA targets.`, category: 'Distributed Architecture' },
            { text: `Design ${company}'s real-time event streaming pipeline handling millions of events per second with exactly-once semantics.`, category: 'Large-Scale Systems' },
          ],
        },
      };

      const candidates =
        mockPool[difficulty]?.[questionType] ||
        mockPool.medium.technical;
      const picked = candidates[questionIndex % candidates.length];

      return {
        text: picked.text,
        type: questionType,
        category: picked.category,
        orderIndex: questionIndex,
        difficulty,
      };
    }

    let ragContext = '';
    if (env.USE_RAG) {
      try {
        console.log(`🔍  RAG: retrieving adaptive context for ${company} (${difficulty} · ${questionType})...`);
        const ragService = require('../rag/ragService');
        const retrieved = await ragService.retrieveContext({
          company,
          role: jobRole,
          difficulty,
          type: questionType,
          count: 5,
        });

        if (retrieved.length > 0) {
          ragContext = ragService.buildContextString(retrieved);
          console.log(`✅  RAG: retrieved ${retrieved.length} adaptive context(s)`);
        }
      } catch (ragError) {
        console.warn(`⚠️   RAG adaptive lookup failed: ${ragError.message} — continuing without context`);
      }
    }

    const messages = promptBuilder.buildSingleQuestionPrompt({
      company,
      jobRole,
      difficulty,
      questionType,
      questionIndex,
      totalQuestions,
      previousQuestions,
      ragContext,
      resumeText,
      jobDescription,
    });

    return this.executeWithRetry('generate adaptive interview question', async () => {
      const raw = await this.call(messages, { temperature: 0.7, max_tokens: 1000, operation: 'generate_single_question' });
      return responseParser.parseSingleQuestion(raw, {
        orderIndex: questionIndex,
        difficulty,
      });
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
        operation: 'evaluate_answer',
      });
      return responseParser.parseEvaluation(raw);
    });
  }

  async generateFollowUp({ question, answer, evaluation, company, jobRole }) {
    if (env.USE_AI_MOCK) {
      console.log('ℹ️   Using AI Mock follow-up question (USE_AI_MOCK is active)');
      return `To follow up on your ${question.category || question.type || 'previous'} answer for ${company}, what specific edge cases, trade-offs, or failure modes would you handle in production?`;
    }

    const messages = promptBuilder.buildFollowUpPrompt({
      question,
      answer,
      evaluation,
      company,
      jobRole,
    });

    return this.executeWithRetry('generate follow-up question', async () => {
      const raw = await this.call(messages, {
        temperature: 0.5,
        max_tokens: 500,
        operation: 'generate_follow_up',
      });
      return responseParser.parseFollowUp(raw);
    });
  }

  _getMockCodingPool(difficulty = 'medium') {
    const pool = [
      {
        title: 'Two Sum',
        category: 'Arrays & Hashing',
        text: 'Given an array of integers and a target integer, find the 0-based indices of the two numbers that add up to target and print them space-separated (smaller index first). Exactly one valid solution exists.\n\nExample:\nInput:\n4\n2 7 11 15\n9\nOutput:\n0 1',
        inputFormat: 'Line 1: n (integer)\nLine 2: n space-separated integers\nLine 3: target (integer)',
        outputFormat: 'Two space-separated 0-based indices i j (i < j)',
        constraints: '2 <= n <= 10^5, -10^9 <= nums[i] <= 10^9',
        starterCode: {
          javascript: "const fs = require('fs');\nconst lines = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\nif (lines.length < 3) process.exit(0);\nconst n = Number(lines[0]);\nconst nums = lines.slice(1, 1 + n).map(Number);\nconst target = Number(lines[1 + n]);\n\n// Return array [i, j]\nfunction twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n\nconsole.log(twoSum(nums, target).join(' '));",
          python: "import sys\n\ndef solve():\n    tokens = sys.stdin.read().strip().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    nums = list(map(int, tokens[1:1+n]))\n    target = int(tokens[1+n])\n    # Write your O(n) solution below\n    seen = {}\n    for i, val in enumerate(nums):\n        need = target - val\n        if need in seen:\n            print(f\"{seen[need]} {i}\")\n            return\n        seen[val] = i\n\nif __name__ == '__main__':\n    solve()",
          java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) {\n                System.out.println(seen.get(need) + \" \" + i);\n                return;\n            }\n            seen.put(nums[i], i);\n        }\n    }\n}",
        },
        testCases: [
          { stdin: '4\n2 7 11 15\n9', expectedOutput: '0 1', explanation: 'nums[0] + nums[1] = 2 + 7 = 9', isHidden: false },
          { stdin: '3\n3 2 4\n6', expectedOutput: '1 2', explanation: 'nums[1] + nums[2] = 2 + 4 = 6', isHidden: false },
          { stdin: '2\n3 3\n6', expectedOutput: '0 1', explanation: 'Duplicate values at indices 0 and 1', isHidden: true },
        ],
      },
      {
        title: 'Valid Parentheses',
        category: 'Stack',
        text: 'Given a string s containing only the characters (, ), {, }, [ and ], determine if the input string has valid balanced brackets. Print true or false.\n\nExample:\nInput: ()[]{}\nOutput: true',
        inputFormat: 'Single line containing bracket string s',
        outputFormat: 'true or false',
        constraints: '1 <= s.length <= 10^4',
        starterCode: {
          javascript: "const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\n\nfunction isValid(str) {\n  // Write your solution here\n  return false;\n}\n\nconsole.log(String(isValid(s)));",
          python: "import sys\n\ndef is_valid(s: str) -> bool:\n    # Write your solution here\n    return False\n\nif __name__ == '__main__':\n    s = sys.stdin.read().strip()\n    print('true' if is_valid(s) else 'false')",
          java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNextLine() ? sc.nextLine().trim() : \"\";\n        // Print true or false\n        System.out.println(\"false\");\n    }\n}",
        },
        testCases: [
          { stdin: '()[]{}', expectedOutput: 'true', explanation: 'Each bracket closes in order', isHidden: false },
          { stdin: '([)]', expectedOutput: 'false', explanation: 'Mismatched closing order', isHidden: false },
          { stdin: '{[()]}', expectedOutput: 'true', explanation: 'Nested balanced brackets', isHidden: true },
        ],
      },
      {
        title: 'Maximum Subarray Sum',
        category: 'Dynamic Programming',
        text: 'Given an integer array nums, find the contiguous subarray (containing at least one number) which has the largest sum and print its sum.\n\nExample:\nInput:\n9\n-2 1 -3 4 -1 2 1 -5 4\nOutput:\n6',
        inputFormat: 'Line 1: n (integer)\nLine 2: n space-separated integers',
        outputFormat: 'Single integer representing the maximum subarray sum',
        constraints: '1 <= n <= 10^5, -10^4 <= nums[i] <= 10^4',
        starterCode: {
          javascript: "const fs = require('fs');\nconst tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst n = tokens[0];\nconst nums = tokens.slice(1, 1 + n);\n\nfunction maxSubArray(arr) {\n  // Write Kadane's algorithm here\n  return 0;\n}\n\nconsole.log(maxSubArray(nums));",
          python: "import sys\n\ndef solve():\n    tokens = list(map(int, sys.stdin.read().split()))\n    if not tokens:\n        return\n    n = tokens[0]\n    nums = tokens[1:1+n]\n    # Write Kadane's algorithm here\n    print(0)\n\nif __name__ == '__main__':\n    solve()",
          java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        // Write Kadane's algorithm here\n        System.out.println(0);\n    }\n}",
        },
        testCases: [
          { stdin: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', explanation: 'Subarray [4, -1, 2, 1] sums to 6', isHidden: false },
          { stdin: '5\n5 4 -1 7 8', expectedOutput: '23', explanation: 'Whole array sums to 23', isHidden: false },
          { stdin: '3\n-3 -2 -5', expectedOutput: '-2', explanation: 'All negative elements edge case', isHidden: true },
        ],
      },
    ];

    return pool.map((p, idx) => ({
      text: p.text,
      type: 'technical',
      category: p.category,
      orderIndex: idx,
      difficulty,
      isCodingQuestion: true,
      codingMeta: {
        title: p.title,
        inputFormat: p.inputFormat,
        outputFormat: p.outputFormat,
        constraints: p.constraints,
        starterCode: p.starterCode,
        testCases: p.testCases,
      },
    }));
  }

  async generateCodingQuestions({
    company,
    jobRole,
    difficulty = 'medium',
    count = 3,
    resumeText = '',
    jobDescription = '',
  }) {
    if (env.USE_AI_MOCK) {
      console.log(`ℹ️   Using AI Mock coding questions (${difficulty}, count=${count})`);
      const pool = this._getMockCodingPool(difficulty);
      const out = [];
      for (let i = 0; i < count; i++) {
        const base = pool[i % pool.length];
        out.push({ ...base, orderIndex: i });
      }
      return out;
    }

    const messages = promptBuilder.buildCodingQuestionsPrompt({
      company,
      jobRole,
      difficulty,
      count,
      resumeText,
      jobDescription,
    });

    return this.executeWithRetry('generate coding questions', async () => {
      const raw = await this.call(messages, { temperature: 0.6, max_tokens: 4500, operation: 'generate_coding_questions' });
      return responseParser.parseCodingQuestions(raw, { difficulty });
    });
  }

  async generateSingleCodingQuestion({
    company,
    jobRole,
    difficulty = 'medium',
    questionIndex = 0,
    previousQuestions = [],
    resumeText = '',
    jobDescription = '',
  }) {
    if (env.USE_AI_MOCK) {
      console.log(`ℹ️   Using AI Mock adaptive coding question #${questionIndex + 1} (${difficulty})`);
      const pool = this._getMockCodingPool(difficulty);
      const base = pool[questionIndex % pool.length];
      return { ...base, orderIndex: questionIndex, difficulty };
    }

    const messages = promptBuilder.buildCodingQuestionsPrompt({
      company,
      jobRole,
      difficulty,
      count: 1,
      previousQuestions,
      resumeText,
      jobDescription,
    });

    return this.executeWithRetry('generate adaptive coding question', async () => {
      const raw = await this.call(messages, { temperature: 0.6, max_tokens: 3000, operation: 'generate_single_coding_question' });
      return responseParser.parseSingleCodingQuestion(raw, {
        orderIndex: questionIndex,
        difficulty,
      });
    });
  }

  async evaluateCodeAnswer({ question, language, code, testResults, company, jobRole }) {
    if (env.USE_AI_MOCK) {
      const total = testResults?.testsTotal || 1;
      const passed = testResults?.testsPassed || 0;
      const ratio = passed / total;
      const technicalScore = Math.round((4 + ratio * 5.5) * 10) / 10;
      const communicationScore = code.trim().length > 40 ? 8.0 : 6.0;
      const depthScore = Math.round((5 + ratio * 4) * 10) / 10;
      const overallScore =
        Math.round((technicalScore * 0.4 + communicationScore * 0.3 + depthScore * 0.3) * 10) / 10;

      return {
        technicalScore,
        communicationScore,
        depthScore,
        overallScore,
        feedback: `Your ${language} solution passed ${passed} of ${total} Judge0 test cases for ${question.codingMeta?.title || 'this problem'}.`,
        strengths: passed === total ? 'Passes all sample and edge test cases cleanly.' : 'Reasonable structure and standard input parsing.',
        improvements: passed < total ? 'Inspect failing test cases and edge conditions carefully.' : 'Consider commenting time and space complexity explicitly.',
        suggestedAnswer: `An optimal ${company} solution solves ${question.codingMeta?.title || 'the problem'} cleanly in linear or optimal asymptotic time.`,
        evaluatedAt: new Date(),
      };
    }

    const messages = promptBuilder.buildCodeEvaluationPrompt({
      question,
      language,
      code,
      testResults,
      company,
      jobRole,
    });

    return this.executeWithRetry('evaluate your code submission', async () => {
      const raw = await this.call(messages, { temperature: 0.2, max_tokens: 2000, operation: 'evaluate_code_answer' });
      return responseParser.parseEvaluation(raw);
    });
  }
}

module.exports = new AIService();
