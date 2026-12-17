# StudySprint

**Plan. Study. Achieve.**

StudySprint is a client-side student study planner and progress tracker built with React, TypeScript, Vite, and Tailwind CSS. It helps students log study sessions with topic and confidence tracking, plan weekly study blocks, monitor rolling 7-day study goals, visualize subject trends, manage exam countdowns, and receive automatic revision and target alerts—all persisted locally in the browser with no login, backend server, or external database required.

---

## Problem Statement

Students frequently track study time informally or rely on generic to-do lists that fail to highlight **which subjects are falling behind** or **which topics have low confidence**. Without visibility into session duration, confidence trends, and revision gaps, it is easy to over-study comfortable subjects while neglecting weaker areas until right before an exam.

StudySprint addresses this by bringing structured session logging, rolling 7-day analytics, revision gap reminders, a focus timer, a weekly planner, and exam countdowns together in one responsive web application.

---

## Features

### Core Features
- **Add Study Entry (F1)**: Log study sessions with date, subject (plus quick-select subject chips), optional topic, duration in minutes, 1–5 confidence rating, and optional notes. Validation rejects blank subjects, invalid or future dates, out-of-range confidence values, and invalid durations.
- **Saved History (F2)**: View all recorded study sessions sorted newest first, with source badges (`Manual` / `Focus Timer`), topics, durations, confidence ratings, and notes persisted across browser refreshes and restarts.
- **Edit & Delete (F3)**: Update any saved session in place via an accessible edit modal or delete sessions after confirmation, recalculating dashboard metrics, charts, confidence averages, and alerts immediately.
- **Search & Filters (F4)**: Live search across subjects, topics, and notes, alongside subject dropdown filtering, custom `From` / `To` date filters, quick 7-day / 30-day presets, and one-click filter reset.
- **Weekly Goal & Dashboard (F5)**: Displays rolling 7-day study hours, weekly goal target with inline updates, progress percentage, remaining hours, active study days, total sessions, weakest-subject detection, and dynamic student welcome illustrations synced with the user's selected profile gender.
- **Smart Alerts (F6)**:
  - **Revision Reminders**: Automatically flags previously studied subjects that have not been reviewed in 3 or more calendar days.
  - **Weekly Goal Notifications**: Calculates exact remaining time needed to hit the weekly study target (or celebrates when achieved) inside the interactive notifications drawer.

### Additional Features
- **Focus Timer (`Study Arena`)**: Real-time Pomodoro & Deep Work countdown (`25m`, `50m`, `15m`, `5m`, plus custom duration) with start, pause, resume, reset, optional audio chime, and duplicate-safe logging directly into Study History.
- **Weekly Study Planner (`Study Arena`)**: Monday–Sunday study block scheduler with weekday filters, planned vs. completed tracking, and quick actions to start a block in the Focus Timer or log it as a completed session.
- **Exam Countdown Manager (`Study Arena`)**: Track upcoming exams with date, subject, notes, and urgency countdowns.
- **Study Deep Analysis (`Analysis`)**: Dedicated desktop and Android/mobile analytics views featuring Study Time by Subject, 7-Day Study Habit Trend, Average Confidence by Subject, Actionable Recommendations, Subject Confidence tracking, and Revision Priority.
- **Profile & Demo Controls (`Profile`)**: Customize display name, optional age, gender preference (updating the Dashboard welcome illustration independently), avatar style, weekly goal, achievement badges, and Load / Reset Demo Data or Clear All Data actions.

---

## Technologies Used

- **React 19** (`react`, `react-dom`) — Component-based UI and state management
- **TypeScript** — Static typing across data models, analytics, and components
- **Vite 8** (`vite`, `@vitejs/plugin-react`) — Fast development server and production bundler
- **Tailwind CSS v4** (`@tailwindcss/vite`, `tailwindcss`, `autoprefixer`) — Utility-first responsive styling
- **Recharts** (`recharts`) — Subject duration, 7-day trend, and confidence visualizations
- **Lucide React** (`lucide-react`) — UI iconography

---

## Installation Instructions

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **npm** 9+ (or compatible package manager)

### Setup
1. Clone the repository:
   ```bash
   git clone <your-github-repository-url>
   cd <repository-folder>
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

---

## How to Run Locally

Start the Vite development server:
```bash
npm run dev
```

Open the application in your browser at:
```text
http://localhost:3000
```

> No `.env` file, API keys, database setup, or login credentials are required to run StudySprint locally.

---

## Build & Deployment Commands

### Type Check & Production Build
```bash
# 1. Run TypeScript type check
npm run lint

# 2. Build optimized static assets into dist/
npm run build

# 3. Preview the production build locally
npm run preview
```

### Static Hosting Deployment
Because StudySprint is a purely client-side SPA using in-app state navigation and `localStorage`, the generated `dist/` folder can be deployed directly to any static host:

- **Vercel**:
  ```bash
  npx vercel --prod
  ```
  *(Framework Preset: `Vite`, Build Command: `npm run build`, Output Directory: `dist`)*
- **Netlify**:
  ```bash
  npx netlify-cli deploy --prod --dir=dist
  ```
- **GitHub Pages** *(set `base` in `vite.config.ts` to `'/<repo-name>/'` if deploying to a project subpath)*:
  ```bash
  npm run build
  npx gh-pages -d dist
  ```

---

## Project Structure

```text
├── index.html                        # HTML entry point & Google Fonts
├── metadata.json                     # App name and description
├── package.json                      # Scripts and dependencies
├── tsconfig.json                     # TypeScript compiler configuration
├── vite.config.ts                    # Vite + Tailwind v4 + static asset copy config
├── .gitignore                        # Git ignore rules
├── public/
│   └── assets/aistudio/              # Static asset folder
└── src/
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Top-level app state, persistence, timer & modal wiring
    ├── index.css                     # Tailwind CSS v4 entry and utility/theme styles
    ├── assets/images/                # Local student welcome illustrations
    ├── types/
    │   └── study.ts                  # TypeScript interfaces (sessions, exams, planner, profile)
    ├── hooks/
    │   └── useIsCompactScreen.ts     # Viewport breakpoint hook for compact/mobile layouts
    ├── utils/
    │   ├── analytics.ts              # Rolling 7-day metrics, weakest subject, alerts, streaks, badges
    │   ├── date.ts                   # Local YYYY-MM-DD parsing, validation & formatting
    │   └── storage.ts                # localStorage read/write helpers & demo dataset generator
    ├── components/
    │   ├── AddSessionModal.tsx       # Modal wrapper for logging a study session
    │   ├── ConfirmDialog.tsx         # Accessible confirmation dialog
    │   ├── EditSessionModal.tsx      # Modal wrapper for editing an existing session
    │   ├── ExamCountdownManager.tsx  # Add/list/delete exam countdowns
    │   ├── Layout.tsx                # Responsive sidebar & mobile header/bottom navigation
    │   ├── NotificationsBell.tsx     # Smart alerts drawer (revision, goal, exam reminders)
    │   ├── SessionForm.tsx           # Shared validated study session form (with Topic field)
    │   ├── StudentAvatar.tsx         # Customizable SVG student avatar renderer
    │   └── WeeklyPlanner.tsx         # Monday–Sunday study block planner
    └── pages/
        ├── AnalysisPage.tsx          # Desktop & mobile study analytics, charts & recommendations
        ├── DashboardPage.tsx         # Weekly KPIs, welcome card & goal controls
        ├── HistoryPage.tsx           # Searchable, filterable & editable study session history
        ├── ProfilePage.tsx           # Student profile, avatar picker, badges & data management
        └── StudyArenaPage.tsx        # Focus Timer, Log Study, Exam Countdown & Weekly Planner tabs
```

---

## Data Storage Explanation

StudySprint stores **100% of user data locally in the browser** via `window.localStorage`—no login, backend server, or external database is used. All reads and writes include JSON validation and sanitization to handle corrupted or partial values safely.

| `localStorage` Key | Purpose |
| --- | --- |
| `studysprint_sessions_v1` | Saved manual and timer study sessions (date, subject, topic, minutes, confidence, notes) |
| `studysprint_exams_v1` | Exam countdown entries |
| `studysprint_settings_v1` | Weekly study goal target (`weeklyGoalHours`) |
| `studysprint_profile_v1` | Display name, optional age, gender preference, and selected avatar ID |
| `studysprint_weekly_planner_v1` | Monday–Sunday weekly planner study blocks and completion state |

---

## AI Tools & Third-Party Libraries Disclosure

- **AI Assistance**: Google AI Studio / Gemini was used during development to assist with code generation, refactoring, documentation, and automated verification.
- **Runtime Third-Party Libraries**: `react`, `react-dom`, `recharts`, and `lucide-react`.
- **Build & Tooling Dependencies**: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `autoprefixer`, and `typescript`. *(The project template's `package.json` also lists `@google/genai`, `dotenv`, `express`, and `motion`, though StudySprint's application source code makes zero runtime calls to external AI APIs or backend services.)*
