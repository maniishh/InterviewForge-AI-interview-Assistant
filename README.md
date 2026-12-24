# InterviewForge — AI Interview Preparation Platform

InterviewForge is a full-stack AI mock interview platform for practicing technical, behavioral, system-design, and coding interviews. Candidates configure targeted interview loops, respond via text, voice dictation, real-time spoken conversation, or an in-browser code editor, and receive deterministic rubric scoring, automatic follow-up probes, performance analytics, downloadable PDF reports, and a personalized 4-week study roadmap.

---

## Engineering Highlights

- **Multi-Modal Interview Engine**: Supports **Text**, **Browser Speech Dictation** (with live microphone waveform and code-computed delivery metrics), **Real-Time Live Voice** (via short-lived ephemeral tokens for Gemini Live API and OpenAI Realtime API), and **In-Browser Coding Rounds** (Monaco Editor executed remotely via Judge0).
- **Deterministic Rubric Scoring & Concurrency Safety**: Rather than trusting raw LLM total scores, the backend computes every question and session score deterministically (`Technical * 0.4 + Communication * 0.3 + Depth * 0.3`), guards answer submissions with atomic Mongoose updates against duplicate concurrent requests, and requires all questions to be answered before session completion.
- **Adaptive Difficulty State Machine**: Optional `adaptive` mode generates questions one at a time, dynamically raising difficulty on scores `>= 8` and lowering it on scores `< 5`, recording every transition in `difficultyHistory`.
- **Automatic Follow-Up Probing**: Automatically generates one targeted follow-up question whenever an answer scores below `7`, grades the follow-up, and blends it into the final question score.
- **Optional RAG Company Grounding**: Embeds query context locally in Node.js using `@xenova/transformers` (`all-MiniLM-L6-v2`, 384-dimensional vectors) and queries Pinecone (`ragService.js`) to ground generated questions in real company/role examples, degrading gracefully to pure LLM generation when unavailable.
- **Remote Code Sandbox Without Server-Side Execution**: Executes **JavaScript (Node.js)**, **Python 3**, and **Java (OpenJDK)** submissions against sample and hidden test cases through Judge0 (`judge0Service.js`), keeping API keys on the backend and never running untrusted user code on the Express server.
- **In-Memory Resume & JD Personalization**: Parses optional PDF resumes up to `2 MB` (first `10` pages) directly from memory using `pdf-parse` without storing uploaded files, strips control characters, escapes tag delimiters, and wraps resume/JD text inside isolated XML data boundaries so prompts treat them strictly as data.
- **Observability & Hardening**: Protects routes with `HttpOnly` JWT cookies, `bcryptjs`, Joi schemas, Helmet, allowlisted CORS, `trust proxy` IP resolution, per-user AI rate limiters (`express-rate-limit`), and `AsyncLocalStorage`-backed JSON logging (`logger.js`) tracking latency, errors, and token usage while redacting answers, transcripts, resumes, and secrets.

---

## Implemented Features

### Interview Setup & Session Workspace
- **Company & Role Targeting**: Choose suggested chips or enter custom companies and roles with live autocomplete filtering.
- **Difficulty, Count & Format Mix**: Configure `easy`, `medium`, or `hard` difficulty and `3`, `5`, `7`, or `10` questions across a balanced mix of **Technical**, **Behavioral**, and **System Design** questions.
- **Live Session Preview**: Updates active modes, estimated session duration, and difficulty-tailored prep tips dynamically during setup.
- **Static & Adaptive Modes**: Run full pre-generated interviews (`static`) or question-by-question difficulty adaptation (`adaptive`).
- **Resume PDF & Job Description Context**: Tailor questions with an optional PDF resume (`<= 2 MB`) and job description (`<= 5,000` chars).
- **Distraction-Free Interview Room**: Live progress bar, question-type hints, live word count with `< 15`-word brevity warning, reload-safe per-question and total timers (`timeTakenSeconds`), reload state recovery, automatic transient AI retries, and inline retry actions that preserve unsaved drafts.

### Voice & Live Voice Modes
- **Speech-to-Text Dictation**: Captures spoken answers via the Web Speech API with live Web Audio API microphone bars, interim transcript display, re-record controls, and inline transcript editing.
- **Code-Computed Delivery Metrics**: For voice-submitted answers only, calculates `wordsPerMinute`, `fillerWordCount`, and `longPauses` deterministically in code (`voiceMetrics.js`) and stores them alongside the answer.
- **Optional Real-Time Live Voice**: Requests single-use ephemeral tokens from the backend (`POST /api/v1/interviews/:id/live/token`) for **Gemini Live API** (`@google/genai` `v1alpha` `authTokens.create`) or **OpenAI Realtime API** (`POST /v1/realtime/client_secrets`). Supports spoken questions, barge-in interruption, live transcription, spoken follow-ups, configurable max duration (`LIVE_VOICE_MAX_SECONDS`, `60–1800s`), full transcript scoring on completion, and automatic fallback to text mode if unavailable.

### Coding Round
- **Monaco Editor Workspace**: Integrated `@monaco-editor/react` editor with synced Light/Dark themes, problem statement, I/O specifications, constraints, and resettable starter code.
- **Multi-Language Judge0 Runner**: Supports **JavaScript (Node.js)**, **Python 3**, and **Java (OpenJDK)**, running sample cases (`Run Code`) and full hidden edge-case suites (`Submit Code`) with `codeSubmissions` persistence and AI review.

### AI Feedback, Analytics, Reports & Study Roadmap
- **Per-Question & Final Feedback**: Visual score rings, strengths, improvement areas, ideal answer outlines, follow-up sub-cards, code test pass counts, voice delivery badges, and full accordion breakdowns.
- **Analytics Dashboard**: Powered by server-side MongoDB aggregation pipelines (`analyticsService.js`) with personal bests, improvement deltas, average seconds per question (pacing), Recharts trend graphs with a 3-session moving average, strong/weak topic analysis, company breakdowns, and difficulty stats.
- **Searchable Interview History**: Search past sessions by company or role, filter by difficulty, and sort by date or score.
- **Client-Side PDF Reports**: **Download report** action on Feedback and History builds an A4 multi-section PDF (`jsPDF`) containing scores, questions, submitted answers, pacing, voice metrics, and improvements.
- **4-Week AI Study Roadmap**: Generates a week-by-week plan from an analytics snapshot (`roadmapService.js`) with interactive daily completion checklists (`progressPct`) and curated resource priorities.

### Account, UI & Public Catalog
- **Authentication & Demo Access**: Register/login with live password strength feedback, change password securely (`PATCH /api/v1/auth/update-password`), or explore immediately via **One-Click Demo User** (`POST /api/v1/auth/demo`).
- **Themes & Navigation**: Light (default), Dark, and System themes persisted without initial-load flash, collapsible desktop sidebar, mobile drawer, and a public `/features` directory searchable and filterable without signing in.

---

## Architecture

```text
+-------------------------------------------------------------------------+
|                    React 19 + Vite Frontend (port 5173)                 |
|  Auth / Demo | Setup | Dashboard & Analytics (Recharts) | Roadmap | PDF |
|  Interview Room: Text + Web Speech/Audio + Live Voice + Monaco Editor   |
+------------------------------------+------------------------------------+
                                     |
                        HTTPS / REST (Cookies + JSON / FormData)
                        (/api proxied in Vite dev & Nginx prod)
                                     |
                                     v
+-------------------------------------------------------------------------+
|                     Express.js Backend API (port 5000)                  |
|  trust proxy -> Helmet -> CORS -> Structured Logger -> Rate Limiters    |
|  Joi Validators & Multer (in-memory PDF) -> JWT Auth Middleware         |
+----+------------------+-----------------+------------------+------------+
     |                  |                 |                  |
     v                  v                 v                  v
+---------+    +----------------+  +-------------+   +---------------+
| MongoDB |    | AI & RAG Layer |  | Live Voice  |   | Judge0 Engine |
| Users   |    | Gemini / OpenAI|  | Ephemeral   |   | Remote Code   |
| Sessions|    | + Retry/Parser |  | Tokens      |   | Sandbox       |
| Roadmaps|    | + Pinecone +   |  | (Gemini Live|   | (JS / Python  |
| Aggs    |    |   MiniLM-L6-v2 |  |  & OpenAI)  |   |  / Java)      |
+---------+    +----------------+  +-------------+   +---------------+
```

### API Route Groups (`/api/v1`)
- `GET /api/v1/health` — Service health and environment status
- `POST /api/v1/auth/register`, `/login`, `/demo`, `/logout`, `GET /me`, `PATCH /update-password` — Cookie authentication and account management
- `POST /api/v1/interviews/start`, `/:id/submit`, `/:id/follow-up`, `/:id/next-question`, `/:id/code/run`, `/:id/code/submit`, `/:id/live/token`, `/:id/live/complete`, `/:id/complete`, `GET /:id` — Static, adaptive, coding, and live voice interview orchestration
- `GET /api/v1/history`, `GET /api/v1/history/:id` — Paginated, filterable session history
- `GET /api/v1/analytics/dashboard`, `/overview`, `/trends`, `/topics`, `/companies`, `/breakdown` — MongoDB aggregation analytics
- `POST /api/v1/roadmap/generate`, `GET /active`, `/history`, `/:id`, `PATCH /:id/task/complete`, `DELETE /:id` — Personalized roadmap CRUD and progress updates

---

## Tech Stack

- **Frontend**: React 19, Vite 8, React Router 7, Tailwind CSS, Axios, Lucide React, Recharts, `@monaco-editor/react`, `@google/genai`, `jsPDF`, Web Speech API, Web Audio API
- **Backend**: Node.js (`>= 18`), Express 4, Mongoose 9, Joi, `jsonwebtoken`, `bcryptjs`, Multer, `pdf-parse`, Helmet, CORS, Morgan, `express-rate-limit`
- **AI, Search & Sandbox**: `@google/genai`, `openai`, `@pinecone-database/pinecone`, `@xenova/transformers` (`all-MiniLM-L6-v2`), Judge0 CE / RapidAPI
- **Infra & Quality**: MongoDB 7, Docker & Docker Compose, Nginx, Node built-in test runner (`node --test`), ESLint, GitHub Actions

---

## Project Structure

```text
InterviewForge/
├── .github/workflows/ci.yml   # GitHub Actions CI (backend tests + frontend lint & build)
├── docker-compose.yml         # Production-style containers (MongoDB, backend, Nginx frontend)
├── docker-compose.dev.yml     # Local dev containers with hot reload
├── backend/
│   ├── config/                # Env validation (env.js) & MongoDB connection
│   ├── controllers/           # auth, interview, history, analytics, roadmap controllers
│   ├── data/                  # RAG seed data & question templates
│   ├── middleware/            # JWT protect, Joi validate, Multer memory upload, rate limiters, errorHandler
│   ├── models/                # Mongoose schemas (User, Session, Roadmap)
│   ├── rag/                   # Local MiniLM-L6-v2 embedder, Pinecone vector store, retriever & seeder
│   ├── routes/                # Express routers mounted under /api/v1
│   ├── services/              # aiService, liveVoiceService, judge0Service, resumeService, analyticsService, roadmapService, demoUserService
│   ├── tests/                 # node --test suites with mocked AI (auth, scoring, submission, logger)
│   ├── utils/                 # AppError, prompt builders, responseParser, voiceMetrics, structured logger, cookies
│   ├── validators/            # Joi schemas
│   ├── .env.example
│   ├── Dockerfile
│   └── Dockerfile.dev
└── frontend/
    ├── src/
    │   ├── api/               # Axios client with cookie credentials and response interceptors
    │   ├── components/        # UI primitives, Interview, Coding, Live Voice, Analytics, Roadmap & Layout components
    │   ├── context/           # AuthContext & ThemeContext
    │   ├── data/              # featuresData.js (source of truth for /features)
    │   ├── hooks/             # useAuth, useSpeechRecognition, useAudioLevel, useLiveVoiceSession, etc.
    │   ├── pages/             # Login, Register, Features, Dashboard, Setup, Interview, Feedback, History, Analytics, Roadmap, Settings
    │   └── utils/             # voiceMetrics, pcmAudio, pdfReportGenerator
    ├── nginx.conf             # Production SPA routing + /api proxy to backend:5000
    ├── Dockerfile
    └── Dockerfile.dev
```

---

## Local Setup

### Prerequisites
- **Node.js** `>= 18` (Node `20` is used in Docker and CI) and `npm`
- **MongoDB** (local service or MongoDB Atlas)
- **Gemini API key** (`GEMINI_API_KEY`) or **OpenAI API key** (`OPENAI_API_KEY`) matching `AI_PROVIDER`

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your `MONGODB_URI`, `JWT_SECRET`, and AI provider key, then start the server:

```bash
# Development (nodemon)
npm run dev

# Or standard start
npm start
```

Health check: `http://localhost:5000/api/v1/health`

Optional — seed the RAG index into MongoDB & Pinecone (requires `PINECONE_API_KEY` and `USE_RAG=true`):

```bash
npm run seed:rag
```

### 2. Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## Running with Docker

Docker runs **MongoDB 7**, the **Express backend**, and the **React frontend** on an isolated bridge network with persistent MongoDB storage. Runtime environment variables are loaded from `backend/.env` and excluded from image builds via `.dockerignore`.

### Production-Style Stack (Nginx + Express + MongoDB)

```bash
docker compose up --build
```

- **Frontend**: `http://localhost:5173` (Nginx serves the compiled Vite bundle and proxies `/api/` to `backend:5000`)
- **Backend API**: `http://localhost:5000/api/v1/health`
- **MongoDB**: `localhost:27017` (`mongodb_data` persistent volume; Compose overrides `MONGODB_URI` to `mongodb://mongodb:27017/interviewforge`)

### Hot-Reload Development Stack

```bash
docker compose -f docker-compose.dev.yml up --build
```

Mounts `./backend` and `./frontend` source directories with `nodemon` (`5000`) and Vite HMR (`5173`).

### Useful Commands

```bash
docker compose up --build -d              # Run detached
docker compose ps                         # Inspect service health
docker compose logs -f                    # Stream logs
docker compose down                       # Stop containers (keeps database volume)
docker compose down -v                    # Stop containers and remove database volume
docker compose build --no-cache && docker compose up -d
```

---

## Environment Variables

### Backend (`backend/.env`)

Validated on startup in `backend/config/env.js` (template in `backend/.env.example`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Express HTTP port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `CLIENT_URL` | No | `https://interview-forge-omega.vercel.app` (`.env.example`: `http://localhost:5173`) | Allowed CORS origin alongside `http://localhost:5173` and `http://localhost:3000` |
| `MONGODB_URI` | **Yes** | — | MongoDB connection URI (`docker-compose*.yml` overrides to `mongodb://mongodb:27017/interviewforge`) |
| `JWT_SECRET` | **Yes** | — | Secret key for signing JWT auth cookies |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token lifetime |
| `AI_PROVIDER` | No | `openai` | Active AI backend: `openai` or `gemini` |
| `OPENAI_API_KEY` | Conditional | `""` | Required when `AI_PROVIDER=openai` |
| `OPENAI_REALTIME_MODEL` | No | `gpt-realtime` | Model for OpenAI Realtime Live Voice |
| `GEMINI_API_KEY` | Conditional | `""` | Required when `AI_PROVIDER=gemini` |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Model for question generation, grading, follow-ups, and roadmaps |
| `GEMINI_LIVE_MODEL` | No | `models/gemini-2.5-flash-native-audio-preview-12-2025` | Model for Gemini Live API audio sessions |
| `LIVE_VOICE_MAX_SECONDS` | No | `600` | Max Live Voice session duration in seconds (clamped `60–1800`) |
| `USE_AI_MOCK` | No | `false` | Set `true` to use deterministic mock AI outputs locally |
| `USE_RAG` | No | `false` | Set `true` to enable Pinecone + `all-MiniLM-L6-v2` retrieval |
| `PINECONE_API_KEY` | No | `""` | Pinecone API key when `USE_RAG=true` or running `npm run seed:rag` |
| `PINECONE_INDEX_NAME` | No | `interviewforge-questions` | Pinecone index name for 384-dim embeddings |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | General API rate-limiter window in ms (15 min default) |
| `RATE_LIMIT_MAX` | No | `100` | Max general requests per IP in `RATE_LIMIT_WINDOW_MS` |
| `JUDGE0_API_URL` | No | `https://ce.judge0.com` | Backend Judge0 execution endpoint |
| `JUDGE0_API_KEY` | No | `""` | Optional `X-Auth-Token` or RapidAPI key for Judge0 |
| `JUDGE0_API_HOST` | No | `""` | Optional `X-RapidAPI-Host` header for RapidAPI Judge0 |
| `DOCKER_MONGODB_URI` | No | `mongodb://mongodb:27017/interviewforge` | Optional MongoDB URI override used by Docker Compose |
| `ENABLE_TEST_LOGS` | No | `""` | Set `true` during tests to print JSON logs from `logger.js` |

### Frontend (`frontend/.env*`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | API base URL used by Axios (`docker-compose*.yml` passes `/api/v1`; `frontend/.env.production` sets the deployed backend URL) |
| `VITE_PROXY_TARGET` | No | `http://localhost:5000` | Vite dev server `/api` proxy target (`docker-compose.dev.yml` sets `http://backend:5000`) |

---

## Testing & CI

### Backend Tests
Runs mocked-AI suites covering auth, deterministic scoring, concurrency-safe submission, and log redaction (`backend/tests/auth.test.js`, `scoring.test.js`, `submission.test.js`, `logger.test.js`):

```bash
cd backend
npm test
```

### Frontend Lint & Build

```bash
cd frontend
npm run lint
npm run build
```

### GitHub Actions CI
`.github/workflows/ci.yml` automatically runs on pushes and pull requests to `main` and `master`:
1. **Backend Tests**: Node 20 -> `npm ci` -> `npm test`
2. **Frontend Lint & Build**: Node 20 -> `npm ci` -> `npm run lint` -> `npm run build`
