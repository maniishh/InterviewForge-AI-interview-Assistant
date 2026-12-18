'use strict';

const crypto  = require('crypto');
const User    = require('../models/User');
const Session = require('../models/Session');
const Roadmap = require('../models/Roadmap');

const DEMO_EMAIL = 'demo@interviewforge.ai';
const DEMO_NAME  = 'Demo User';

/**
 * Build realistic completed interview sessions for first-time demo setup
 * so History, Analytics, and Roadmap immediately demonstrate the full product.
 */
function buildSampleSessions(userId) {
  const now = Date.now();
  const daysAgo = (d, mins = 0) => new Date(now - d * 86400000 - mins * 60000);

  return [
    {
      userId,
      company: 'Amazon',
      jobRole: 'Backend Engineer',
      difficulty: 'medium',
      status: 'completed',
      startedAt: daysAgo(6, 22),
      completedAt: daysAgo(6),
      storedDurationMinutes: 22,
      overallScore: 6.4,
      avgTechnicalScore: 6.3,
      avgCommunicationScore: 7.0,
      avgDepthScore: 6.0,
      weakTopics: ['Distributed Systems'],
      strongTopics: ['Leadership'],
      questionTypeCount: { technical: 1, behavioral: 1, systemDesign: 1 },
      questions: [
        {
          text: 'Design a rate limiter for an API gateway handling 50k requests/second.',
          type: 'system-design',
          category: 'Distributed Systems',
          orderIndex: 0,
          difficulty: 'medium',
        },
        {
          text: 'Explain how database indexing works and when a B-Tree index can hurt write throughput.',
          type: 'technical',
          category: 'Databases',
          orderIndex: 1,
          difficulty: 'medium',
        },
        {
          text: 'Tell me about a time you had to disagree with a technical decision and commit.',
          type: 'behavioral',
          category: 'Leadership',
          orderIndex: 2,
          difficulty: 'medium',
        },
      ],
      answers: [
        {
          questionIndex: 0,
          text: 'I would place a Redis-backed token bucket in front of the gateway services so counters stay shared across instances, with a fallback local limit if Redis times out.',
          submittedAt: daysAgo(6, 15),
          timeTakenSeconds: 380,
        },
        {
          questionIndex: 1,
          text: 'A B-Tree index keeps keys sorted so lookups are O(log n) instead of full scans. Every insert or update also updates the index pages, which adds write amplification.',
          submittedAt: daysAgo(6, 8),
          timeTakenSeconds: 290,
        },
        {
          questionIndex: 2,
          text: 'During a release crunch, our team wanted to ship without caching. I benchmarked DB load, shared numbers, and we agreed on a small Redis TTL cache that cut latency 40%.',
          submittedAt: daysAgo(6, 1),
          timeTakenSeconds: 310,
        },
      ],
      evaluations: [
        {
          questionIndex: 0,
          technicalScore: 5.5,
          communicationScore: 6.0,
          depthScore: 5.0,
          overallScore: 5.4,
          feedback: 'Good choice of token bucket with Redis, though multi-region synchronization and race conditions need more detail.',
          strengths: 'Clear high-level architecture and sensible fallback strategy.',
          improvements: 'Discuss atomic Lua scripts in Redis, sliding window trade-offs, and key sharding.',
          suggestedAnswer: 'Use a Redis Cluster with atomic Lua scripts implementing token bucket or sliding window log, partitioned by tenant/IP key, with circuit-breaker fallback to local in-memory counters.',
          evaluatedAt: daysAgo(6, 15),
        },
        {
          questionIndex: 1,
          technicalScore: 6.5,
          communicationScore: 7.0,
          depthScore: 6.0,
          overallScore: 6.5,
          feedback: 'Solid explanation of read vs write trade-offs on B-Tree indexes.',
          strengths: 'Accurate complexity reasoning and clear mention of write amplification.',
          improvements: 'Mention composite index column ordering, covering indexes, and page splits.',
          suggestedAnswer: 'B-Tree indexes speed up range and equality queries in O(log n) by traversing balanced nodes, at the cost of extra disk I/O and page splits during inserts, updates, and deletes.',
          evaluatedAt: daysAgo(6, 8),
        },
        {
          questionIndex: 2,
          technicalScore: 7.0,
          communicationScore: 8.0,
          depthScore: 7.0,
          overallScore: 7.3,
          feedback: 'Strong STAR structure backed by measurable impact.',
          strengths: 'Data-driven persuasion and concrete outcome metric (40% latency drop).',
          improvements: 'Briefly explain how you monitored cache invalidation edge cases after launch.',
          suggestedAnswer: 'Frame Situation, Task, data-backed Action, and measurable Result while highlighting alignment with teammates.',
          evaluatedAt: daysAgo(6, 1),
        },
      ],
    },
    {
      userId,
      company: 'Google',
      jobRole: 'Software Engineer',
      difficulty: 'medium',
      status: 'completed',
      startedAt: daysAgo(3, 19),
      completedAt: daysAgo(3),
      storedDurationMinutes: 19,
      overallScore: 7.6,
      avgTechnicalScore: 7.7,
      avgCommunicationScore: 7.8,
      avgDepthScore: 7.3,
      weakTopics: [],
      strongTopics: ['Data Structures', 'Algorithms'],
      questionTypeCount: { technical: 2, behavioral: 1, systemDesign: 0 },
      questions: [
        {
          text: 'How would you implement an LRU Cache with O(1) get and put operations?',
          type: 'technical',
          category: 'Data Structures',
          orderIndex: 0,
          difficulty: 'medium',
        },
        {
          text: 'Find the k most frequent elements in a stream of integers. Discuss time and space complexity.',
          type: 'technical',
          category: 'Algorithms',
          orderIndex: 1,
          difficulty: 'medium',
        },
        {
          text: 'Describe a complex bug you debugged in production and what safeguards you added afterward.',
          type: 'behavioral',
          category: 'Ownership',
          orderIndex: 2,
          difficulty: 'medium',
        },
      ],
      answers: [
        {
          questionIndex: 0,
          text: 'Combine a HashMap mapping keys to doubly linked list nodes. On get or put, move the accessed node to the head and evict from the tail in O(1) time.',
          submittedAt: daysAgo(3, 12),
          timeTakenSeconds: 260,
        },
        {
          questionIndex: 1,
          text: 'Maintain a frequency hash map and a min-heap of size k. Each update takes O(log k) time, or use bucket sort for O(n) in batch mode.',
          submittedAt: daysAgo(3, 6),
          timeTakenSeconds: 310,
        },
        {
          questionIndex: 2,
          text: 'We saw memory spikes from unclosed event listeners in a React view. I profiled heap snapshots, fixed cleanup in useEffect, and added an automated regression check.',
          submittedAt: daysAgo(3, 1),
          timeTakenSeconds: 280,
        },
      ],
      evaluations: [
        {
          questionIndex: 0,
          technicalScore: 8.5,
          communicationScore: 8.0,
          depthScore: 7.5,
          overallScore: 8.1,
          feedback: 'Spot-on data structure pairing with clear O(1) operation walkthrough.',
          strengths: 'Accurate invariant explanation and clean edge-case awareness.',
          improvements: 'Mention thread-safety / locking considerations if shared across workers.',
          suggestedAnswer: 'Use a hash table plus a doubly linked list with sentinel head/tail nodes to avoid null checks on insertion and eviction.',
          evaluatedAt: daysAgo(3, 12),
        },
        {
          questionIndex: 1,
          technicalScore: 7.5,
          communicationScore: 7.5,
          depthScore: 7.5,
          overallScore: 7.5,
          feedback: 'Great comparison between streaming min-heap and batch bucket sort.',
          strengths: 'Clear complexity analysis for both streaming and static inputs.',
          improvements: 'Address count-min sketch for unbounded cardinality streams.',
          suggestedAnswer: 'For bounded memory streams, pair approximate frequency sketches (Count-Min Sketch) with a min-heap of size k.',
          evaluatedAt: daysAgo(3, 6),
        },
        {
          questionIndex: 2,
          technicalScore: 7.0,
          communicationScore: 8.0,
          depthScore: 7.0,
          overallScore: 7.3,
          feedback: 'Clear root-cause investigation and lasting preventive fix.',
          strengths: 'Concrete tooling reference (heap snapshots) and follow-up test.',
          improvements: 'Share the user-facing impact metrics before and after the fix.',
          suggestedAnswer: 'Highlight detection, isolation, remediation, and systemic prevention.',
          evaluatedAt: daysAgo(3, 1),
        },
      ],
    },
    {
      userId,
      company: 'Stripe',
      jobRole: 'Full Stack Engineer',
      difficulty: 'hard',
      status: 'completed',
      startedAt: daysAgo(1, 25),
      completedAt: daysAgo(1),
      storedDurationMinutes: 25,
      overallScore: 8.3,
      avgTechnicalScore: 8.5,
      avgCommunicationScore: 8.2,
      avgDepthScore: 8.1,
      weakTopics: [],
      strongTopics: ['API Design', 'Reliability'],
      questionTypeCount: { technical: 1, behavioral: 0, systemDesign: 1 },
      questions: [
        {
          text: 'How do you guarantee idempotency for payment charge APIs under retries and network failures?',
          type: 'system-design',
          category: 'API Design',
          orderIndex: 0,
          difficulty: 'hard',
        },
        {
          text: 'Explain optimistic vs pessimistic locking and when each fits financial ledger updates.',
          type: 'technical',
          category: 'Reliability',
          orderIndex: 1,
          difficulty: 'hard',
        },
      ],
      answers: [
        {
          questionIndex: 0,
          text: 'Require a client-generated Idempotency-Key header stored in a transactional table with request hash and serialized response, returning the cached result on duplicate retries.',
          submittedAt: daysAgo(1, 12),
          timeTakenSeconds: 420,
        },
        {
          questionIndex: 1,
          text: 'Optimistic locking uses a version column and retries on conflict, ideal for low contention; pessimistic row locks serialize hot accounts to prevent retry storms.',
          submittedAt: daysAgo(1, 2),
          timeTakenSeconds: 360,
        },
      ],
      evaluations: [
        {
          questionIndex: 0,
          technicalScore: 8.5,
          communicationScore: 8.5,
          depthScore: 8.2,
          overallScore: 8.4,
          feedback: 'Thorough idempotency design covering key storage, payload mismatch detection, and replay.',
          strengths: 'Strong grasp of transactional atomicity and in-flight lock states.',
          improvements: 'Mention key expiration TTLs and handling concurrent identical requests with 409/lock wait.',
          suggestedAnswer: 'Persist idempotency keys atomically with an in-progress state, validate request parameter hashes, and store final response payloads for deterministic replay.',
          evaluatedAt: daysAgo(1, 12),
        },
        {
          questionIndex: 1,
          technicalScore: 8.5,
          communicationScore: 8.0,
          depthScore: 8.0,
          overallScore: 8.2,
          feedback: 'Sharp distinction between contention profiles in ledger workloads.',
          strengths: 'Practical awareness of hot-account lock contention and retry storms.',
          improvements: 'Mention append-only double-entry ledger patterns to minimize in-place updates.',
          suggestedAnswer: 'Use append-only double-entry rows where possible and SELECT FOR UPDATE on balance summary rows for hot-account serialization.',
          evaluatedAt: daysAgo(1, 2),
        },
      ],
    },
  ];
}

function buildSampleRoadmap(userId) {
  return {
    userId,
    analyticsSnapshot: {
      avgOverallScore: 7.4,
      avgTechnicalScore: 7.5,
      avgCommunicationScore: 7.7,
      avgDepthScore: 7.1,
      totalSessions: 3,
      weakTopics: ['Distributed Systems'],
      strongTopics: ['Data Structures', 'Algorithms', 'API Design', 'Reliability'],
    },
    title: '4-Week Senior Backend & System Design Mastery Plan',
    summary:
      'Built from your 3 completed interviews (7.4/10 avg). Your DSA and API reliability fundamentals are strong; this roadmap sharpens Distributed Systems depth and multi-region trade-offs.',
    targetScore: 9.0,
    estimatedWeeks: 4,
    isActive: true,
    progressPct: 10,
    phases: [
      {
        phase: 1,
        title: 'Distributed Systems Core',
        weekRange: 'Weeks 1–2',
        focus: 'Close gaps in rate limiting, caching consistency, and consensus trade-offs',
        weeks: [
          {
            week: 1,
            theme: 'Rate Limiting, Caching & Atomic State',
            goal: 'Design 3 stateful distributed components with failure-mode analysis',
            dailyTasks: [
              {
                day: 'Monday',
                task: 'Study sliding window vs token bucket rate limiting in Redis Clusters',
                duration: '60 minutes',
                category: 'system-design',
                difficulty: 'medium',
                resource: 'System Design Primer — Rate Limiter',
                completed: true,
                completedAt: new Date(Date.now() - 86400000),
              },
              {
                day: 'Tuesday',
                task: 'Implement atomic token bucket logic with Lua script semantics',
                duration: '75 minutes',
                category: 'technical',
                difficulty: 'medium',
                resource: 'Redis Lua Scripting Docs',
                completed: false,
              },
              {
                day: 'Wednesday',
                task: 'Practice explaining cache stampede & thundering herd mitigations',
                duration: '45 minutes',
                category: 'practice',
                difficulty: 'medium',
                resource: 'InterviewForge Mock Session',
                completed: false,
              },
              {
                day: 'Thursday',
                task: 'Solve 2 LeetCode Medium graph/BFS problems under 40 mins',
                duration: '60 minutes',
                category: 'technical',
                difficulty: 'medium',
                resource: 'NeetCode 150 — Graphs',
                completed: false,
              },
              {
                day: 'Friday',
                task: 'Refine 2 STAR stories around production trade-offs and ownership',
                duration: '45 minutes',
                category: 'behavioral',
                difficulty: 'easy',
                resource: 'STAR Story Worksheet',
                completed: false,
              },
            ],
            weeklyChallenge: 'Complete a timed 45-min Distributed Cache system design mock',
            successMetric: 'Score 8.0+ on depth and trade-off justification',
          },
          {
            week: 2,
            theme: 'Partitioning, Replication & Idempotency',
            goal: 'Master consistent hashing, quorum reads/writes, and payment safety',
            dailyTasks: [
              {
                day: 'Monday',
                task: 'Review consistent hashing with virtual nodes and hot-key mitigation',
                duration: '60 minutes',
                category: 'system-design',
                difficulty: 'hard',
                resource: 'Designing Data-Intensive Applications Ch. 6',
                completed: false,
              },
              {
                day: 'Tuesday',
                task: 'Walk through outbox pattern + idempotent consumer design',
                duration: '60 minutes',
                category: 'system-design',
                difficulty: 'hard',
                resource: 'Microservices Patterns — Transactional Outbox',
                completed: false,
              },
              {
                day: 'Wednesday',
                task: 'Run a Hard Stripe-style API reliability interview in InterviewForge',
                duration: '45 minutes',
                category: 'practice',
                difficulty: 'hard',
                resource: 'InterviewForge',
                completed: false,
              },
              {
                day: 'Thursday',
                task: 'Solve 2 Medium dynamic programming problems with space optimization',
                duration: '75 minutes',
                category: 'technical',
                difficulty: 'medium',
                resource: 'NeetCode 150 — 1D/2D DP',
                completed: false,
              },
              {
                day: 'Friday',
                task: 'Weekly retrospective on weak topics in Analytics dashboard',
                duration: '30 minutes',
                category: 'practice',
                difficulty: 'easy',
                resource: 'InterviewForge Analytics',
                completed: false,
              },
            ],
            weeklyChallenge: 'Design a multi-region notification & webhook delivery pipeline',
            successMetric: 'Articulate CAP theorem and backpressure handling cleanly',
          },
        ],
      },
    ],
    keyResources: [
      {
        name: 'Designing Data-Intensive Applications',
        type: 'book',
        url: 'https://dataintensive.net',
        priority: 'must-have',
        reason: 'Directly strengthens Distributed Systems depth and storage trade-offs',
      },
      {
        name: 'NeetCode 150',
        type: 'platform',
        url: 'https://neetcode.io',
        priority: 'recommended',
        reason: 'Keeps algorithm speed sharp alongside system design prep',
      },
      {
        name: 'System Design Primer',
        type: 'repo',
        url: 'https://github.com/donnemartin/system-design-primer',
        priority: 'must-have',
        reason: 'Fast reference for rate limiters, caching, and sharding patterns',
      },
    ],
    behavioralPlan: {
      focus: 'Quantified impact and architectural trade-off storytelling',
      starStories: 6,
      practiceFrequency: 'Twice weekly for 30 minutes',
      topics: ['Technical Disagreement', 'Production Incidents', 'Cross-Team Ownership', 'Ambiguity'],
    },
    mockInterviewSchedule: {
      startingWeek: 1,
      frequency: '2 mock interviews per week (1 System Design, 1 Technical)',
      focus: 'Speak assumptions aloud before diving into component diagrams',
    },
  };
}

/**
 * Ensures the shared demo/viewer account exists and has initial sample data
 * so anyone clicking "Demo User" can immediately explore every feature.
 */
async function ensureDemoUser() {
  let user = await User.findOne({ email: DEMO_EMAIL }).select('+isActive');

  if (!user) {
    user = await User.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash: crypto.randomBytes(24).toString('hex'),
      role: 'user',
      isActive: true,
    });
  } else if (!user.isActive) {
    user.isActive = true;
    await user.save();
  }

  const sessionCount = await Session.countDocuments({ userId: user._id });
  if (sessionCount === 0) {
    await Session.insertMany(buildSampleSessions(user._id));
  }

  const roadmapCount = await Roadmap.countDocuments({ userId: user._id });
  if (roadmapCount === 0) {
    await Roadmap.create(buildSampleRoadmap(user._id));
  }

  return user;
}

module.exports = {
  DEMO_EMAIL,
  DEMO_NAME,
  ensureDemoUser,
};
