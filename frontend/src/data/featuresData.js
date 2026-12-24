import {
  Building2,
  SlidersHorizontal,
  Layers,
  Eye,
  Database,
  TrendingUp,
  FileText,
  Briefcase,
  RotateCcw,
  Maximize2,
  ListChecks,
  Lightbulb,
  Timer,
  AlertTriangle,
  Mic,
  Gauge,
  Radio,
  Code2,
  Terminal,
  Cpu,
  Target,
  Sparkles,
  CornerDownRight,
  ClipboardCheck,
  LayoutDashboard,
  Activity,
  LineChart,
  PieChart,
  History,
  Map,
  CheckSquare,
  Download,
  Lock,
  UserCheck,
  Palette,
  PanelLeft,
} from 'lucide-react';

export const FEATURE_CATEGORIES = [
  {
    id: 'interview',
    label: 'Interview',
    description: 'Configure targeted interview loops and practice in a focused workspace.',
  },
  {
    id: 'ai-feedback',
    label: 'AI Feedback',
    description: 'Structured rubric scoring, targeted follow-ups, and detailed breakdowns.',
  },
  {
    id: 'voice',
    label: 'Voice',
    description: 'Dictation transcripts, code-calculated speaking metrics, and live audio rounds.',
  },
  {
    id: 'coding',
    label: 'Coding',
    description: 'In-browser Monaco Editor problems verified remotely with Judge0.',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Score progression, topic strengths, company stats, and searchable history.',
  },
  {
    id: 'roadmap',
    label: 'Roadmap',
    description: 'AI-generated weekly study plans built from your actual interview results.',
  },
  {
    id: 'reports',
    label: 'Reports',
    description: 'Portable PDF interview summaries ready to save or share.',
  },
  {
    id: 'account',
    label: 'Account',
    description: 'Secure authentication, instant demo access, themes, and navigation.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Configure your loop',
    description:
      'Pick a target company, role, difficulty, question count, optional resume/JD context, and modes like Adaptive, Coding, or Live Voice.',
  },
  {
    step: '02',
    title: 'Answer your way',
    description:
      'Respond by typing, voice dictation with delivery metrics, real-time spoken conversation, or writing code in JavaScript, Python, or Java.',
  },
  {
    step: '03',
    title: 'Get instant scoring & probes',
    description:
      'Each answer is graded on Technical Accuracy, Communication, and Depth, with automatic follow-up questions when scores fall below 7.',
  },
  {
    step: '04',
    title: 'Track & improve',
    description:
      'Review question-by-question feedback, download a PDF report, explore Analytics trends, and follow an AI-generated weekly study roadmap.',
  },
];

export const FEATURES = [
  // Interview (Setup + Session Workspace)
  {
    id: 'company-role-targeting',
    category: 'interview',
    name: 'Company & Role Targeting',
    description:
      'Enter any target company and job role or pick suggested chips with live autocomplete filtering.',
    icon: Building2,
  },
  {
    id: 'difficulty-question-count',
    category: 'interview',
    name: 'Difficulty & Question Count',
    description:
      'Choose Entry, Mid, or Senior difficulty along with 3, 5, 7, or 10 interview questions.',
    icon: SlidersHorizontal,
  },
  {
    id: 'multi-format-mix',
    category: 'interview',
    name: 'Balanced Question Formats',
    description:
      'Generates a mix of Technical, Behavioral, and System Design questions tailored to company style.',
    icon: Layers,
  },
  {
    id: 'live-session-preview',
    category: 'interview',
    name: 'Live Session Preview & Tips',
    description:
      'See active modes, estimated duration, and difficulty-specific preparation tips update as you configure.',
    icon: Eye,
  },
  {
    id: 'rag-company-prompts',
    category: 'interview',
    name: 'RAG Company Grounding',
    description:
      'Retrieves real company interview examples from Pinecone when enabled to ground questions and grading.',
    icon: Database,
  },
  {
    id: 'adaptive-difficulty',
    category: 'interview',
    name: 'Adaptive Difficulty Mode',
    description:
      'Generates one question at a time, stepping difficulty up on scores of 8+ and down below 5.',
    icon: TrendingUp,
  },
  {
    id: 'resume-pdf-personalization',
    category: 'interview',
    name: 'In-Memory Resume PDF Context',
    description:
      'Extracts text from optional PDF resumes up to 2 MB in memory without saving the file, treated strictly as data.',
    icon: FileText,
  },
  {
    id: 'job-description-context',
    category: 'interview',
    name: 'Job Description Personalization',
    description:
      'Paste up to 5,000 characters from a job posting to tailor questions inside isolated data boundaries.',
    icon: Briefcase,
  },
  {
    id: 'ai-retry-draft-keep',
    category: 'interview',
    name: 'Automatic Retry & Draft Preservation',
    description:
      'Retries transient AI errors automatically and shows inline Retry actions while keeping your typed answer intact.',
    icon: RotateCcw,
  },
  {
    id: 'distraction-free-workspace',
    category: 'interview',
    name: 'Distraction-Free Interview Room',
    description:
      'Dedicated session header with question counter, format and difficulty badges, and progress indicators.',
    icon: Maximize2,
  },
  {
    id: 'progress-bar-reload-recovery',
    category: 'interview',
    name: 'Progress Bar & Reload Recovery',
    description:
      'Tracks completion across a live progress bar and preserves active questions, drafts, and state across page reloads.',
    icon: ListChecks,
  },
  {
    id: 'contextual-answer-hints',
    category: 'interview',
    name: 'Question-Type Answer Hints',
    description:
      'Displays focused answering guidance beneath each prompt such as STAR structure or complexity reminders.',
    icon: Lightbulb,
  },
  {
    id: 'reload-safe-timers',
    category: 'interview',
    name: 'Per-Question & Session Timers',
    description:
      'Measures time spent per question and total session duration across reloads and saves timeTakenSeconds.',
    icon: Timer,
  },
  {
    id: 'short-answer-warning',
    category: 'interview',
    name: 'Word Count & Brevity Warning',
    description:
      'Counts response words live and warns before submission if an answer is shorter than 15 words.',
    icon: AlertTriangle,
  },

  // Voice
  {
    id: 'speech-to-text-dictation',
    category: 'voice',
    name: 'Speech-to-Text Dictation',
    description:
      'Speak answers aloud with live audio waveforms, interim transcription, re-record controls, and transcript editing.',
    icon: Mic,
  },
  {
    id: 'deterministic-voice-metrics',
    category: 'voice',
    name: 'WPM, Fillers & Long Pauses',
    description:
      'Computes words per minute, filler word count, and long pauses in code and saves them only for voice answers.',
    icon: Gauge,
  },
  {
    id: 'live-voice-interview',
    category: 'voice',
    name: 'Real-Time Live Voice Mode',
    description:
      'Streams two-way AI audio via short-lived tokens with barge-in interruption, follow-ups, time limits, and text fallback.',
    icon: Radio,
  },

  // Coding
  {
    id: 'monaco-code-editor',
    category: 'coding',
    name: 'Monaco Code Editor',
    description:
      'Includes an interactive Monaco Editor with Light/Dark themes, I/O specs, constraints, and starter code reset.',
    icon: Code2,
  },
  {
    id: 'multi-language-coding',
    category: 'coding',
    name: 'JavaScript, Python & Java Support',
    description:
      'Switch between pre-configured JavaScript, Python 3, and Java templates for every coding challenge.',
    icon: Terminal,
  },
  {
    id: 'judge0-sandbox-execution',
    category: 'coding',
    name: 'Remote Judge0 Test Execution',
    description:
      'Runs sample and hidden edge test cases safely through Judge0 on the backend and records results in codeSubmissions.',
    icon: Cpu,
  },

  // AI Feedback
  {
    id: 'rubric-scoring',
    category: 'ai-feedback',
    name: '4-Dimension Rubric Scoring',
    description:
      'Scores answers on Technical Accuracy (40%), Communication (30%), and Depth (30%) with instant visual rings.',
    icon: Target,
  },
  {
    id: 'strengths-improvements-outline',
    category: 'ai-feedback',
    name: 'Feedback & Ideal Answer Outlines',
    description:
      'Delivers tailored feedback, specific strengths, actionable improvements, and an ideal response outline after every turn.',
    icon: Sparkles,
  },
  {
    id: 'automatic-follow-ups',
    category: 'ai-feedback',
    name: 'Automatic Follow-Up Probes',
    description:
      'Asks one targeted follow-up question when a score drops below 7 and blends follow-up scores into the final grade.',
    icon: CornerDownRight,
  },
  {
    id: 'detailed-feedback-review',
    category: 'ai-feedback',
    name: 'Question-by-Question Review',
    description:
      'Inspect expandable accordions with answers, code test counts, voice metrics, follow-ups, and performance tier labels.',
    icon: ClipboardCheck,
  },

  // Analytics
  {
    id: 'dashboard-overview',
    category: 'analytics',
    name: 'Dashboard Overview',
    description:
      'Displays completed interview counts, category score averages, a progression chart, and recent session shortcuts.',
    icon: LayoutDashboard,
  },
  {
    id: 'analytics-kpis-pacing',
    category: 'analytics',
    name: 'Performance KPIs & Average Pacing',
    description:
      'Tracks personal best, recent improvement delta, average interview duration, and average seconds per question.',
    icon: Activity,
  },
  {
    id: 'score-trend-chart',
    category: 'analytics',
    name: 'Interactive Score Trend Chart',
    description:
      'Compare Overall, Technical, Communication, Depth, and a 3-session moving average with interactive series toggles.',
    icon: LineChart,
  },
  {
    id: 'topic-company-difficulty-stats',
    category: 'analytics',
    name: 'Topic, Company & Difficulty Stats',
    description:
      'Highlights strong and weak topics with trends alongside company, difficulty, and format breakdowns.',
    icon: PieChart,
  },
  {
    id: 'searchable-interview-history',
    category: 'analytics',
    name: 'Searchable Interview History',
    description:
      'Search past sessions by company or role, filter by difficulty, and sort by date or score.',
    icon: History,
  },

  // Roadmap
  {
    id: 'ai-study-roadmap',
    category: 'roadmap',
    name: 'Personalized 4-Week Study Plan',
    description:
      'Generates a multi-week curriculum tailored to your weak topics, target score, and past sessions.',
    icon: Map,
  },
  {
    id: 'daily-checklists-resources',
    category: 'roadmap',
    name: 'Task Checklists & Resource Guides',
    description:
      'Check off daily study tasks to update completion progress and review prioritized courses and STAR schedules.',
    icon: CheckSquare,
  },

  // Reports
  {
    id: 'pdf-report-export',
    category: 'reports',
    name: 'Downloadable PDF Reports',
    description:
      'Export a formatted A4 PDF from Feedback or History containing scores, questions, answers, pacing, and improvements.',
    icon: Download,
  },

  // Account
  {
    id: 'email-auth-strength',
    category: 'account',
    name: 'Cookie Auth & Password Meter',
    description:
      'Register and sign in with HttpOnly cookie sessions, visibility toggles, and a live password strength checker.',
    icon: Lock,
  },
  {
    id: 'one-click-demo-login',
    category: 'account',
    name: 'One-Click Demo Account',
    description:
      'Explore the full platform immediately as Demo User without creating or verifying a new account.',
    icon: UserCheck,
  },
  {
    id: 'light-dark-system-themes',
    category: 'account',
    name: 'Light, Dark & System Themes',
    description:
      'Switch appearance presets anytime with persistent preferences and zero flash on initial page load.',
    icon: Palette,
  },
  {
    id: 'collapsible-sidebar-settings',
    category: 'account',
    name: 'Collapsible Sidebar & Settings',
    description:
      'Navigate via a collapsible desktop sidebar or mobile drawer and update your account password securely in Settings.',
    icon: PanelLeft,
  },
];
