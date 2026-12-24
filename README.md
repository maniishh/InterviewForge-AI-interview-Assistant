# InterviewForge — AI Interview Preparation Platform

InterviewForge is a full-stack AI mock interview platform for practicing technical, behavioral, system-design, and coding interviews. Candidates can configure role- and company-targeted loops, answer by typing, browser speech dictation, live two-way voice, or an in-browser code editor, and receive deterministic rubric scoring, automatic follow-up probes, analytics, PDF reports, and personalized 4-week study roadmaps.

A public feature directory is available without signing in at `/features`.

---

## Screenshots

> **Note:** Replace the placeholder paths below with captured screenshots in `docs/screenshots/` when publishing visuals.

| View | Placeholder |
| --- | --- |
| **Login & One-Click Demo Access** | `![Login and Demo Access](docs/screenshots/login-demo.png)` *(Placeholder)* |
| **Dashboard & Performance Analytics** | `![Dashboard and Analytics](docs/screenshots/dashboard-analytics.png)` *(Placeholder)* |
| **Interview Workspace (Text, Voice & Monaco Coding)** | `![Interview Workspace](docs/screenshots/interview-workspace.png)` *(Placeholder)* |
| **Live Voice Interview Mode** | `![Live Voice Mode](docs/screenshots/live-voice.png)` *(Placeholder)* |
| **Feedback Breakdown & PDF Export** | `![AI Feedback Breakdown](docs/screenshots/feedback-report.png)` *(Placeholder)* |
| **AI Study Roadmap & Public `/features` Page** | `![Roadmap and Features](docs/screenshots/roadmap-features.png)` *(Placeholder)* |

---

## Implemented Features

### Interview Setup & Session Workspace
- **Company & Role Targeting**: Select suggested chips or enter any custom company and job role with autocomplete filtering.
- **Difficulty & Question Count**: Configure `easy`, `medium`, or `hard` difficulty and `3`, `5`, `7`, or `10` questions across a balanced mix of **Technical**, **Behavioral**, and **System Design** formats.
- **Live Session Preview**: Updates estimated duration, active modes, and difficulty-specific tips in real time before starting.
- **Adaptive Difficulty Mode (`mode: "adaptive"`)**: Generates one question at a time, automatically stepping difficulty up after scores of `>= 8` and stepping down after scores `< 5` (alongside the default `static` mode).
- **Resume PDF & Job Description Context**: Optionally upload a PDF resume (validated in memory up to 2 MB / first 10 pages, sanitized, and never persisted to disk) and/or paste up to 5,000 characters from a job description. Untrusted text is isolated inside XML-style data tags so prompts treat it strictly as data.
- **Optional RAG Company Grounding**: When `USE_RAG=true`, embeds interview queries locally with `@xenova/transformers` (`all-MiniLM-L6-v2`, 384-dimensional vectors) and retrieves matching company/role examples from Pinecone (`ragService.js`), falling back cleanly to direct AI generation if no matches or vector store errors occur.
- **Distraction-Free Interview Room**: Includes a progress bar, question-type answering hints, live word counter with brevity warning (`< 15` words), reload-safe per-question and total session timers (`timeTakenSeconds`), reload state recovery, automatic transient AI retries, and inline error retry that preserves typed drafts.

### Voice & Live Voice Modes
- **Speech-to-Text Dictation**: Uses the Web Speech API alongside a live Web Audio API microphone waveform, interim transcript preview, re-record controls, and editable transcripts.
- **Deterministic Delivery Metrics**: For voice-submitted answers only, computes `wordsPerMinute`, `fillerWordCount`, and `longPauses` in code (`backend/utils/voiceMetrics.js` / `frontend/src/utils/voiceMetrics.js`) and saves them with the answer.
- **Optional Real-Time Live Voice Mode**: Uses short-lived ephemeral tokens minted on the backend (`POST /api/v1/interviews/:id/live/token`) for either **Gemini Live API** (`@google/genai` `v1alpha` `authTokens.create`) or **OpenAI Realtime API** (`POST /v1/realtime/client_secrets`). Supports spoken questions, barge-in interruption, live audio transcription, spoken follow-up questions, a configurable time cap (`LIVE_VOICE_MAX_SECONDS`, clamped between 60s and 1800s), post-session evaluation of the saved transcript, and automatic fallback to text mode if unavailable.

### Coding Round
- **Interactive Monaco Editor**: Embedded `@monaco-editor/react` IDE synced with the active Light/Dark theme, displaying problem prompt, I/O format, constraints, and resettable starter templates.
- **Multi-Language Support**: Supports **JavaScript (Node.js)**, **Python 3**, and **Java (OpenJDK)**.
- **Remote Judge0 Execution**: Runs sample and hidden test cases safely via the backend `judge0Service.js` (`POST /api/v1/interviews/:id/code/run` and `/code/submit`) and stores execution metrics and test outcomes in `codeSubmissions`—user code is never executed on the Node.js server.

### AI Feedback, Scoring & Follow-Ups
- **Deterministic Weighted Rubric**: The LLM evaluates Technical Accuracy, Communication, and Depth (`0–10` each), while the backend deterministically calculates each question's overall score and session score using:
  `overallScore = Technical * 0.4 + Communication * 0.3 + Depth * 0.3`
- **Actionable Feedback & Outlines**: Provides strengths, improvement areas, and an ideal answer outline per question, plus full accordion review on the Feedback page.
- **Automatic Follow-Up Probes**: Automatically generates one targeted follow-up question when a question scores below `7`, evaluates the follow-up (`POST /api/v1/interviews/:id/follow-up`), blends it into the question score, and renders it directly beneath the original question.
- **Strict Completion & Concurrency Safety**: Rejects session completion until every question is answered and uses atomic Mongoose guards to prevent duplicate concurrent answer submissions.

### Analytics, History, Reports & AI Roadmap
- **Dashboard & Analytics**: Server-side MongoDB aggregations power score KPIs, recent improvement delta, average pacing (`seconds` per question), interactive Recharts trend charts (with a 3-session moving average), strong/weak topic analysis, company stats, and difficulty/category breakdowns.
- **Interview History**: Searchable by company or role, filterable by difficulty, sortable by date or score, with full session review.
- **PDF Report Export**: **Download report** buttons on Feedback and History generate multi-section A4 PDF summaries via `jsPDF` (`scores`, questions, user answers, pacing, voice delivery metrics, and improvements).
- **AI 4-Week Study Roadmap**: Generates a personalized multi-week curriculum from an analytics snapshot (`POST /api/v1/roadmap/generate`), with prioritized resource links, weekly milestones, and interactive daily task checkboxes (`PATCH /api/v1/roadmap/:id/task/complete`).

### Account, Security & Theme System
- **Authentication & Demo Access**: Email/password registration and login using `bcryptjs` password hashing, `HttpOnly` JWT cookies, live password strength indicator, **One-Click Demo User** login (`POST /api/v1/auth/demo`), and password updates (`PATCH /api/v1/auth/update-password`) validated with Joi.
- **Themes & Layout**: Light (default), Dark, and System theme modes persisted without initial load flash, collapsible desktop sidebar, mobile drawer, and public `/features` overview.
- **API Hardening & Observability**: Express `trust proxy` (`1` hop), Helmet headers, allowlisted CORS with credentials, `100kb` JSON body limit, per-user rate limiters (`express-rate-limit`) split across interview creation (`10 / 15m`), submissions (`50 / 15m`), and roadmap generation (`10 / 15m`), plus structured JSON request & AI telemetry logging (`backend/utils/logger.js`) recording latency, error codes, and token usage while redacting answers, transcripts, resumes, and secrets.

---

## Architecture

```text
+-------------------------------------------------------------------------+
|                    React 19 + Vite Frontend (port 5173)                 |
|  Auth/Demo | Dashboard & Analytics (Recharts) | Roadmap | PDF (jsPDF)   |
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
- `POST /api/v1/auth/register`, `/login`, `/demo`, `/logout`, `GET /me`, `PATCH /update-password` — Cookie-based authentication & account management
- `POST /api/v1/interviews/start`, `/:id/submit`, `/:id/follow-up`, `/:id/next-question`, `/:id/code/run`, `/:id/code/submit`, `/:id/live/token`, `/:id/live/complete`, `/:id/complete`, `GET /:id` — Static, adaptive, coding, and live voice interview workflows
- `GET /api/v1/history`, `GET /api/v1/history/:id` — Paginated and filterable past interview sessions
- `GET /api/v1/analytics/dashboard`, `/overview`, `/trends`, `/topics`, `/companies`, `/breakdown` — MongoDB aggregation analytics
- `POST /api/v1/roadmap/generate`, `GET /active`, `/history`, `/:id`, `PATCH /:id/task/complete`, `DELETE /:id` — Personalized roadmap management

---

## Project Structure

```text
InterviewForge/
├── .github/workflows/ci.yml   # GitHub Actions CI (backend tests + frontend lint & build)
├── docker-compose.yml         # Production-style containers (MongoDB, backend, Nginx frontend)
├── docker-compose.dev.yml     # Local dev containers with hot reload
├── backend/
│   ├── config/                # Env validation (env.js) & MongoDB connection
│   ├── controllers/           # Route handlers (auth, interview, history, analytics, roadmap)
│   ├── data/                  # Curated RAG seed data & question templates
│   ├── middleware/            # JWT protect, Joi validate, Multer PDF upload, rate limiters, errorHandler
│   ├── models/                # Mongoose schemas (User, Session, Roadmap)
│   ├── rag/                   # Local MiniLM-L6-v2 embedder, Pinecone client, retriever & seeder
│   ├── routes/                # Express routers for /api/v1/*
│   ├── services/              # aiService, liveVoiceService, judge0Service, resumeService, analyticsService, roadmapService, demoUserService
│   ├── tests/                 # node --test integration/unit suites (mocked AI)
│   ├── utils/                 # AppError, prompt builders, responseParser, voiceMetrics, structured logger, cookies
│   ├── validators/            # Joi schemas
│   ├── .env.example
│   ├── Dockerfile
│   └── Dockerfile.dev
└── frontend/
    ├── src/
    │   ├── api/               # Axios instance (credentials + interceptors)
    │   ├── components/        # Reusable UI, Interview, Coding, Live Voice, Analytics, Roadmap & Layout components
    │   ├── context/           # AuthContext & ThemeContext
    │   ├── data/              # featuresData.js (central catalog for /features)
    │   ├── hooks/             # useAuth, useSpeechRecognition, useAudioLevel, useLiveVoiceSession, etc.
    │   ├── pages/             # Login, Register, Features, Dashboard, Setup, Interview, Feedback, History, Analytics, Roadmap, Settings
    │   └── utils/             # voiceMetrics, pcmAudio, pdfReportGenerator
    ├── nginx.conf             # Production SPA fallback + /api reverse proxy
    ├── Dockerfile
    └── Dockerfile.dev
```

---

## Local Setup

### Prerequisites
- **Node.js** `>= 18` (Node `20` is used in Docker and GitHub Actions CI) and `npm`
- **MongoDB** (local instance or MongoDB Atlas connection string)
- An API key for **Google Gemini** (`GEMINI_API_KEY`) or **OpenAI** (`OPENAI_API_KEY`), unless running with `USE_AI_MOCK=true` *(note: `env.js` still requires `GEMINI_API_KEY` or `OPENAI_API_KEY` matching `AI_PROVIDER` at startup even when `USE_AI_MOCK=true`)*

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI, `JWT_SECRET`, and AI provider credentials, then start the server:

```bash
# Development (with nodemon)
npm run dev

# Or production start
npm start
```

Verify the backend health endpoint:

```bash
curl http://localhost:5000/api/v1/health
```

Optional — seed the RAG dataset into MongoDB & Pinecone (requires `PINECONE_API_KEY` and `USE_RAG=true`):

```bash
npm run seed:rag
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite serves the app on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000` by default (configurable via `VITE_PROXY_TARGET` or `VITE_API_URL`).

---

## Running with Docker

Docker runs **MongoDB 7**, the **Express backend**, and the **React frontend** on an isolated bridge network with persistent MongoDB volumes. Secrets are injected from `backend/.env` at runtime and excluded from Docker images via `.dockerignore`.

### Production-Style Stack (Nginx + Express + MongoDB)

```bash
docker compose up --build
```

- **Frontend**: `http://localhost:5173` (Nginx serves the production Vite build and proxies `/api/` to `backend:5000`)
- **Backend API**: `http://localhost:5000/api/v1/health`
- **MongoDB**: `localhost:27017` (persisted in the `mongodb_data` volume; Compose automatically sets `MONGODB_URI` to `mongodb://mongodb:27017/interviewforge` inside the container)

### Hot-Reload Development Stack

```bash
docker compose -f docker-compose.dev.yml up --build
```

Mounts `./backend` and `./frontend` source directories into Node 20 containers running `nodemon` (`5000`) and Vite HMR (`5173`).

### Common Docker Commands

```bash
# Start in detached mode
docker compose up --build -d

# Check status and logs
docker compose ps
docker compose logs -f

# Stop containers (keep MongoDB data)
docker compose down

# Stop containers and remove database volume
docker compose down -v

# Clean rebuild
docker compose build --no-cache && docker compose up -d
```

---

## Environment Variables

### Backend (`backend/.env`)

Defined and validated in `backend/config/env.js` (template in `backend/.env.example`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | HTTP port for the Express server |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `CLIENT_URL` | No | `https://interview-forge-omega.vercel.app` (`.env.example`: `http://localhost:5173`) | Allowed CORS origin alongside `http://localhost:5173` and `http://localhost:3000` |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string (`docker-compose*.yml` overrides to `mongodb://mongodb:27017/interviewforge`) |
| `JWT_SECRET` | **Yes** | — | Secret used to sign and verify JWT session cookies |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `AI_PROVIDER` | No | `openai` | Active LLM provider: `openai` or `gemini` |
| `OPENAI_API_KEY` | Conditional | `""` | Required when `AI_PROVIDER=openai` |
| `OPENAI_REALTIME_MODEL` | No | `gpt-realtime` | Model used for OpenAI Realtime Live Voice sessions |
| `GEMINI_API_KEY` | Conditional | `""` | Required when `AI_PROVIDER=gemini` |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model used for question generation, grading, follow-ups, and roadmaps |
| `GEMINI_LIVE_MODEL` | No | `models/gemini-2.5-flash-native-audio-preview-12-2025` | Model used for Gemini Live API voice sessions |
| `LIVE_VOICE_MAX_SECONDS` | No | `600` | Max duration (in seconds, clamped `60–1800`) for a Live Voice session |
| `USE_AI_MOCK` | No | `false` | Set `true` to use deterministic mock AI responses instead of calling Gemini/OpenAI |
| `USE_RAG` | No | `false` | Set `true` to enable Pinecone + `all-MiniLM-L6-v2` question retrieval |
| `PINECONE_API_KEY` | No | `""` | Pinecone API key (used when `USE_RAG=true` or seeding vectors) |
| `PINECONE_INDEX_NAME` | No | `interviewforge-questions` | Pinecone index name for 384-dim question embeddings |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | General API rate-limiter window in milliseconds (15 min default) |
| `RATE_LIMIT_MAX` | No | `100` | Max requests per IP in `RATE_LIMIT_WINDOW_MS` for general routes |
| `JUDGE0_API_URL` | No | `https://ce.judge0.com` | Base URL for Judge0 code execution API (backend only) |
| `JUDGE0_API_KEY` | No | `""` | Optional auth token or RapidAPI key for Judge0 |
| `JUDGE0_API_HOST` | No | `""` | Optional `X-RapidAPI-Host` header (set when using Judge0 via RapidAPI) |
| `DOCKER_MONGODB_URI` | No | `mongodb://mongodb:27017/interviewforge` | Optional override read by `docker-compose.yml` and `docker-compose.dev.yml` |
| `ENABLE_TEST_LOGS` | No | `""` | Set `true` during tests to print structured JSON logs from `logger.js` |

### Frontend (`frontend/.env*`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | Backend API base URL used by Axios (`docker-compose*.yml` passes `/api/v1`; `frontend/.env.production` sets the deployed Render API URL) |
| `VITE_PROXY_TARGET` | No | `http://localhost:5000` | Vite dev server proxy target for `/api` (`docker-compose.dev.yml` sets `http://backend:5000`) |

---

## Testing & CI

### Backend Tests
Runs Node's built-in test runner with mocked AI calls (`backend/tests/auth.test.js`, `scoring.test.js`, `submission.test.js`, `logger.test.js`):

```bash
cd backend
npm test
```

### Frontend Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

### GitHub Actions Workflow
`.github/workflows/ci.yml` runs on pushes and pull requests to `main` and `master`:
1. **Backend Tests**: Node 20, `npm ci`, `npm test`
2. **Frontend Lint & Build**: Node 20, `npm ci`, `npm run lint`, `npm run build`
