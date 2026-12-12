# Golf Stats Tracker

**Golf Stats Tracker** is a full-stack Single-Page Application (SPA) built for competitive amateur golfers and golf coaches to record on-course performance, monitor current-season statistical trends, and conduct multi-athlete comparative analyses.

---

## 1. Objective & Domain Problem Solved

Competitive golfers and instructors often rely on fragmented scorecards or static spreadsheets that obscure technical trends (such as putting efficiency on greens in regulation, scrambling under pressure, or scoring consistency over time) and make multi-player coaching cumbersome.

**Golf Stats Tracker** addresses this problem through a dual-role platform:
* **For Players:** Provides a structured, mobile-friendly 18-hole scorecard and statistical logger that automatically computes key performance indicators (Scoring Average, Score vs. Par, FIR %, GIR %, Putts/Round, Putts/GIR, Scrambling %, Sand Saves %, Penalties) and visualizes current-season performance through statistical control charts ($\mu_t \pm \sigma_t$).
* **For Coaches:** Enables controlled onboarding via single-use invitation tokens and a consent-based handshake workflow (`Pending` / `Active` / `Declined`) to inspect athletes' current-season dashboards in read-only mode and compare multiple players side-by-side over time.

---

## 2. System Architecture & Technology Stack

The application follows a decoupled **3-Tier Client–Server Architecture**, separating presentation, business logic, and data persistence:

```text
[ React 19 SPA (Vite + React Router + Recharts) ]
                       │
          RESTful JSON over HTTP (Bearer Auth)
                       ▼
[ Flask REST API (Python + SQLAlchemy + Alembic) ]
                       │
                 SQLAlchemy ORM
                       ▼
[ SQLite Relational Database (Joined Table Inheritance) ]
```

### Technology Choices & Architectural Trade-Offs
* **Frontend — React 19, Vite & React Router:** Chosen to deliver a responsive, component-driven Single-Page Application with instant Hot Module Replacement (HMR) during development and declarative client-side routing (`BrowserRouter`, `NavLink`, dynamic `useParams` routes) without full-page reloads.
* **Data Visualization — Recharts:** Selected over static chart images to build interactive, responsive SVG visualizations—specifically a cumulative **Statistical Control Chart** ($\mu_t \pm \sigma_t$) and a **Multi-Athlete Comparison Canvas** supporting continuous time-scale alignment (`scale="time"`) across athletes playing on different dates.
* **Backend — Python & Flask (Blueprints):** Provides a lightweight, modular RESTful API under `/api` with clean separation of concerns (`auth`, `rounds`, `courses`, `stats`, `access`, `coach`), strict server-side input validation, and custom role-based authorization decorators (`@login_required`, `@player_required`, `@coach_required`).
* **Database & ORM — SQLite, SQLAlchemy & Flask-Migrate (Alembic):** SQLite offers zero-configuration portability for local evaluation, while SQLAlchemy ORM eliminates raw SQL (preventing SQL injection) and models `User` $\rightarrow$ `Player` / `Coach` cleanly via **Joined Table Inheritance**. Alembic tracks schema evolution reproducibly in Git.
* **Current-Season Data Scoping:** All KPI aggregations, trend charts, round lists, and coach comparisons are scoped to the active calendar year (`date.today().year`) on the server so historical rounds never skew current-season metrics.

For a detailed breakdown of database tables, REST endpoints, and frontend routes, see [`PROJECT_SPEC.md`](./PROJECT_SPEC.md).

---

## 3. Installation & Local Setup

### Prerequisites
* **Python** 3.11+
* **Node.js** 18+ and **npm**

### Step 1: Clone the Repository
```bash
git clone <your-repository-url>
cd golf-stats-tracker
```

### Step 2: Backend Setup (Flask + SQLite)
```bash
cd backend
python -m venv .venv

# Activate virtual environment:
# On Windows (PowerShell):
.venv\Scripts\Activate.ps1
# On macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Apply database migrations and populate demo data
flask db upgrade
python seed.py

# Start the Flask API server (runs on [http://127.0.0.1:5000](http://127.0.0.1:5000))
flask run
```

### Step 3: Frontend Setup (React + Vite)
Open a second terminal in the project root:
```bash
cd frontend
npm install

# Start the Vite development server (runs on http://localhost:5173)
npm run dev
```

### Demo Accounts (Pre-seeded)
Running `python seed.py` creates 4 courses, 4 players with varying current-season round counts (plus a prior-season round to demonstrate seasonal filtering), 1 coach, and an invitation token:

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Player** | `player@golftracker.com` | `password123` | `tiger_demo` — 8 rounds in 2026 (+1 in 2025), linked to `coach_butch` |
| **Player** | `rory@golftracker.com` | `password123` | `rory_club` — 7 rounds in 2026, linked to `coach_butch` |
| **Player** | `francesco@golftracker.com` | `password123` | `francesco_m` — 6 rounds in 2026, pending request from `coach_butch` |
| **Player** | `nelly@golftracker.com` | `password123` | `nelly_k` — 5 rounds in 2026, unlinked (available for search demo) |
| **Coach** | `coach@golftracker.com` | `password123` | `coach_butch` — PGA Class A Professional |

* **Single-Use Coach Invite Token:** `DEMO-COACH-INVITE-2026` (usable on `/login` $\rightarrow$ *Register as Coach*).

---

## 4. Declaration on the Use of AI Tools

*Dichiarazione uso di AI (in compliance with course examination rules):*

Si dichiara che per la realizzazione del presente progetto software ci si è avvalsi dell'ausilio del seguente strumento di Intelligenza Artificiale Generativa:
* **Google Gemini:** utilizzato come supporto per attività di brainstorming architetturale, generazione di bozze di codice (componenti React, fogli di stile CSS e route/modelli Flask-SQLAlchemy), refactoring e supporto al debugging.

L'architettura complessiva del software, la modellazione del dominio golfistico e le scelte progettuali rimangono frutto dell'elaborazione originale dell'autore. L'autore dichiara di aver effettuato personalmente l'integrazione, la verifica funzionale e di sicurezza del codice generato, **assumendosi la piena e personale responsabilità del progetto presentato**.