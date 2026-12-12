# Golf Stats Tracker — Project Architecture & Technical Specification

## 1. Project Overview & Goals
**Golf Stats Tracker** is a full-stack Single-Page Application (SPA) designed for competitive golfers and golf coaches to log, monitor, and analyze on-course performance over time.

### Core Objectives
* **Role-Based User Management (RBAC):** Secure registration and authentication supporting two distinct user roles (`Player` and `Coach`), modeled via Joined Table Inheritance.
* **Round Logging & Course Setup (Players):** Structured recording of golf rounds (course details, date, tees, 18-hole scorecard with tactile steppers, total score, fairways in regulation, greens in regulation, putts, scrambling, sand saves, penalties, and notes), plus integrated quick-creation of new golf courses (`hole_pars` and `total_fairways`).
* **Current-Season Performance Analytics:** All dashboards, KPI cards, trend charts, round histories, and coach comparisons are strictly scoped to the **current calendar season (`date.today().year`)** so prior-year rounds never distort active competitive metrics.
* **Coaching & Multi-Athlete Analytics (Coaches):**
  * Controlled Coach onboarding via single-use invitation tokens (`coach_invites`).
  * Consent-based Coach–Athlete linking via in-app search (by username and home club) and notification handshake (`Accept` / `Decline`).
  * Read-only inspection of individual athlete dashboards and dynamic multi-athlete comparison canvases.
* **Language Convention:** All codebase identifiers (database tables, columns, API routes, variables) and the entire User Interface (UI) are strictly in **English**.

---

## 2. System Architecture (3-Tier Decoupled)
The application follows a decoupled **3-Tier Architecture** separating presentation, business logic, and data persistence:

1. **Presentation Layer (Frontend):**
   * **Tech Stack:** React 19 (Single-Page Application bundled with Vite), `react-router` (Client-Side Routing via HTML5 History API), Recharts (data visualization), HTML5, CSS3 (Mobile-First responsive design with "Tour Green" & warm cream palette, Flexbox, CSS Grid, and fluid typography).
   * **State Management:** Stateless backend communication; UI state (multi-step forms, comparison slots, authentication token) is managed client-side via React Hooks (`useState`, `useEffect`, `useMemo`) and `localStorage`.
   * **Communication:** Asynchronous non-blocking HTTP requests (`fetch` API with `async/await`) exchanging JSON payloads.

2. **Application / Business Logic Layer (Backend):**
   * **Tech Stack:** Python 3, Flask, Flask-SQLAlchemy, Flask-Migrate (Alembic), `werkzeug.security` (password hashing), Flask CLI commands.
   * **API Design:** Purely **stateless RESTful API** under the `/api` prefix. Endpoints enforce role-based authorization (`@login_required`, `@player_required`, `@coach_required`), strict server-side numeric & domain validation (`parse_req_int`), HTTP semantics (`GET`, `POST`, `PUT`, `DELETE`), idempotency rules, and standard HTTP status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`).

3. **Data Layer (Database):**
   * **Tech Stack:** SQLite (`instance/golf_tracker.db`) accessed via SQLAlchemy ORM (`DeclarativeBase` / `db.Model` with typed `Mapped` columns and Joined Table Inheritance).
   * **Schema Versioning:** Managed exclusively via Alembic migrations (`flask db migrate` / `flask db upgrade`), tracked in Git alongside application code (excluding the `.db` file itself via `.gitignore`).

---

## 3. Course Knowledge & Technical Constraints Applied
The implementation strictly adheres to the concepts and best practices covered in the *Tecnologie Web* course:
* **HTTP & Security (L03, L12, Lab10):** Stateless request-response cycle, proper status codes, CORS configuration, password hashing (`generate_password_hash` / `check_password_hash`), single-use invite tokens, and token-based RBAC route protection.
* **Semantic HTML & Responsive CSS (L04, L05, L15):** Mobile-first approach (`<meta name="viewport">`), accessible forms (`<label>` associations, native HTML5 validation), semantic tags (`<header>`, `<main>`, `<nav>`, `<section>`, `<article>`).
* **JavaScript & React SPA (L06–L08, L11, L14):** Component-based architecture, unidirectional data flow, event-driven UI updates, and asynchronous JSON fetching.
* **Client-Side Routing (Lab12):** Declarative SPA navigation using `<BrowserRouter>`, `<Routes>`, `<Route>`, `<NavLink>`, `<Navigate>`, `useNavigate`, and dynamic URL segments (`useParams` for `/rounds/:roundId/edit` and `/coach/athletes/:athleteId`).
* **State Management (L13):** Strict separation between *Stateless/Idempotent* read operations and *Stateful/Non-Idempotent* mutations.
* **ORM & Database Migrations (Lab10):** Zero raw SQL strings (preventing SQL injection), type-safe model definitions (`Mapped[...]`), Joined Table Inheritance (`polymorphic_identity`), relational integrity via `ForeignKey` and `relationship()`, and schema evolution through `Flask-Migrate`.

---

## 4. Data Model (Joined Table Inheritance & Coaching Schema)

```text
                    ┌─── players (1) ──────< (N) rounds (N) >────── (1) courses
                    │       │
users (1) ──────────┤       └───< (N) coach_players (N) >───┐
                    │                                       │
                    └─── coaches (1) ───────────────────────┘
                            │
                            └─── (0..1) coach_invites
```

### `users` Table (Base Polymorphic Model)
* `id`: `Mapped[int]` (Primary Key)
* `username`: `Mapped[str]` (Unique, Not Null)
* `email`: `Mapped[str]` (Unique, Not Null)
* `password_hash`: `Mapped[str]` (Not Null)
* `home_club`: `Mapped[str | None]` (Golf club affiliation, independent between coach and player)
* `role`: `Mapped[str]` (`'player'` | `'coach'`, Polymorphic Discriminator, Not Null)
* `created_at`: `Mapped[datetime]`

### `players` Table (Inherits from `users`)
* `user_id`: `Mapped[int]` (Primary Key, Foreign Key -> `users.id`, Not Null)
* **Relationships:**
  * `rounds: Mapped[list["Round"]] = db.relationship(back_populates="player", cascade="all, delete-orphan")`
  * `coach_links: Mapped[list["CoachPlayer"]] = db.relationship(back_populates="player", cascade="all, delete-orphan")`

### `coaches` Table (Inherits from `users`)
* `user_id`: `Mapped[int]` (Primary Key, Foreign Key -> `users.id`, Not Null)
* `certification`: `Mapped[str | None]` (Optional coaching qualification, e.g., PGA / FIG)
* **Relationships:**
  * `athlete_links: Mapped[list["CoachPlayer"]] = db.relationship(back_populates="coach", cascade="all, delete-orphan")`

### `coach_invites` Table (Single-Use Coach Registration Tokens)
* `id`: `Mapped[int]` (Primary Key)
* `token`: `Mapped[str]` (Unique, High-Entropy Random Token, Not Null)
* `email`: `Mapped[str | None]` (Optional email restriction)
* `expires_at`: `Mapped[datetime | None]`
* `used_by_user_id`: `Mapped[int | None]` (Foreign Key -> `users.id`)
* `used_at`: `Mapped[datetime | None]`
* `created_at`: `Mapped[datetime]`

### `coach_players` Table (Coach–Athlete Association & Handshake)
* `id`: `Mapped[int]` (Primary Key)
* `coach_id`: `Mapped[int]` (Foreign Key -> `coaches.user_id`, Not Null)
* `player_id`: `Mapped[int]` (Foreign Key -> `players.user_id`, Not Null)
* `status`: `Mapped[str]` (`'pending'` | `'active'` | `'declined'`, Default: `'pending'`)
* `created_at`: `Mapped[datetime]`
* `updated_at`: `Mapped[datetime]`
* **Constraints:** Unique constraint on `(coach_id, player_id)`.

### `rounds` Table
* `id`: `Mapped[int]` (Primary Key)
* `player_id`: `Mapped[int]` (Foreign Key -> `players.user_id`, Not Null)
* `course_id`: `Mapped[int]` (Foreign Key -> `courses.id`, Not Null)
* `date`: `Mapped[date]` (Not Null)
* `tees`: `Mapped[str | None]` (e.g., Championship, White, Yellow, Blue, Red)
* `total_score`: `Mapped[int]` (Gross strokes, Not Null)
* `hole_scores`: `Mapped[list[int]]` (JSON array of 18 integers)
* `fairways_hit`: `Mapped[int | None]` (FIR count, validated `0..course.total_fairways`)
* `greens_in_regulation`: `Mapped[int | None]` (GIR count, validated `0..18`)
* `up_and_downs_made`: `Mapped[int | None]` (validated `<= up_and_downs_attempts`)
* `up_and_downs_attempts`: `Mapped[int | None]` (validated `0..18`)
* `sand_saves_made`: `Mapped[int | None]` (validated `<= sand_saves_attempts`)
* `sand_saves_attempts`: `Mapped[int | None]` (validated `0..18`)
* `total_putts`: `Mapped[int | None]` (validated `0..90`)
* `penalties`: `Mapped[int]` (Default: 0, validated `0..30`)
* `notes`: `Mapped[str | None]` (Optional free-text notes)
* **Relationships:** `player: Mapped["Player"]`, `course: Mapped["Course"]`

### `courses` Table
* `id`: `Mapped[int]` (Primary Key)
* `name`: `Mapped[str]` (Unique, Not Null)
* `par`: `Mapped[int]` (Default: 72)
* `hole_pars`: `Mapped[list[int]]` (JSON array of 18 integers)
* `total_fairways`: `Mapped[int]` (Default: 14)
* `course_rating`: `Mapped[float | None]`
* `slope_rating`: `Mapped[int | None]`
* **Relationships:** `rounds: Mapped[list["Round"]]`

---

## 5. REST API Endpoints

### Authentication (`/api/auth`)
* `POST /api/auth/register` — Register a new `Player` account, or a `Coach` account when a valid, unused `invite_token` is supplied (`201 Created` / `403 Forbidden`).
* `POST /api/auth/login` — Authenticate credentials and return Bearer token + user profile including `role` and `home_club` (`200 OK` / `401 Unauthorized`).
* `GET /api/auth/me` — Retrieve current authenticated user profile (`200 OK`).

### Rounds (`/api/rounds`) — *Player Role (Current Season Scoped)*
* `GET /api/rounds` — List all rounds for the authenticated player in the current calendar year (`date.today().year`), ordered by date descending (`200 OK`).
* `POST /api/rounds` — Log a new round with full server-side validation on all numeric performance inputs (`201 Created` / `400 Bad Request`).
* `GET /api/rounds/<int:round_id>` — Retrieve details of a single round (`200 OK` / `404 Not Found`).
* `PUT /api/rounds/<int:round_id>` — Update an existing round (`200 OK`).
* `DELETE /api/rounds/<int:round_id>` — Delete a round (`204 No Content`).

### Courses (`/api/courses`)
* `GET /api/courses` — List all courses (`200 OK`).
* `GET /api/courses/<int:course_id>` — Retrieve details of a course (`200 OK` / `404 Not Found`).
* `POST /api/courses` — Create a new course with 18 hole pars and total fairways (`201 Created` / `400 Bad Request`).

### Statistics (`/api/stats`) — *Player Role (Current Season Scoped)*
* `GET /api/stats/summary` — Compute aggregated current-season KPIs for the authenticated player (`scoring_average`, `avg_score_to_par`, `fir_percentage`, `gir_percentage`, `avg_gir`, `putts_per_round`, `putts_per_gir`, `best_round`, `scrambling_percentage`, `sand_save_percentage`, `avg_penalties`, `trend`) (`200 OK`).

### Access (`/api/access`) — *Player & Coach Roles*
* `GET /api/access` — List pending/active coaching requests for Players and outgoing link statuses for Coaches (`200 OK`).
* `POST /api/access/requests/<int:link_id>/respond` — Player accepts (`'active'`) or declines (`'declined'`) a coaching link request (`200 OK` / `403 Forbidden`).
* `DELETE /api/access/coaches/<int:coach_id>` — Player revokes an active coach link (`204 No Content`).

### Coaching & Multi-Athlete Analytics (`/api/coach`) — *Coach Role (Current Season Scoped)*
* `GET /api/coach/players/search?q=<username>&club=<home_club>` — Search registered players by username and/or home club, returning current link status (`200 OK`).
* `POST /api/coach/requests` — Send a coaching link request (`status='pending'`) to a target `player_id` (`201 Created` / `409 Conflict`).
* `GET /api/coach/athletes` — List all active linked athletes (`status='active'`) with current-season summary KPIs (`200 OK`).
* `DELETE /api/coach/athletes/<int:player_id>` — Remove an athlete from the coach's roster (`204 No Content`).
* `GET /api/coach/athletes/<int:player_id>/dashboard` — Retrieve current-season stats summary and round history for an active linked athlete (`200 OK` / `403 Forbidden`).
* `GET /api/coach/compare?player_ids=1,2,3` — Retrieve current-season aligned time-series datasets across selected active athletes for dynamic metric comparison charts (`200 OK` / `403 Forbidden`).

---

## 6. Frontend Client-Side Routes (`react-router`)
* `/login` — Authentication view (Login & Registration with optional Coach Invite Token mode).
* `/` — Role-aware home route:
  * **Player:** Personal `StatsDashboard`, `PerformanceCharts` (Control Chart with cumulative $\mu_t \pm \sigma_t$), and `RoundList` (with personal seasonal z-score badge coloring).
  * **Coach:** Coach Roster (`CoachDashboard`) with athlete search/invite bar and active athletes overview.
* `/rounds/new` — *(Player)* 18-hole scorecard & round logging form with integrated inline Course creation.
* `/rounds/:roundId/edit` — *(Player)* Edit existing round via dynamic URL parameter (`useParams`).
* `/coach/athletes/:athleteId` — *(Coach)* Read-only athlete dashboard reusing `StatsDashboard`, `PerformanceCharts`, and `RoundList`.
* `/coach/compare` — *(Coach)* Multi-athlete comparison workspace with roster selector, persistent `Back to Roster` navigation, and dynamic dashed placeholder slots (`+ Add Comparison Statistic`) generating removable multi-line Recharts visualizations.
* `/access` — *(Player & Coach)* Handshake requests (`Accept`/`Decline`) and access revocation.

---

## 7. Repository Structure
```text
golf-stats-tracker/
├── README.md                          # Project overview, setup guide & AI declaration
├── PROJECT_SPEC.md                    # Full technical & architectural specification
├── .gitignore                         # Ignores .venv/, node_modules/, instance/*.db
├── backend/
│   ├── app.py                         # Flask app factory/config, CORS, Blueprints, CLI commands
│   ├── models.py                      # SQLAlchemy models (User, Player, Coach, CoachInvite, CoachPlayer, Round, Course)
│   ├── seed.py                        # Script to generate 4 demo players, 1 coach, invites, 4 courses & 27 rounds
│   ├── routes/
│   │   ├── auth.py                    # /api/auth endpoints
│   │   ├── rounds.py                  # /api/rounds CRUD endpoints (current-season scoped)
│   │   ├── courses.py                 # /api/courses endpoints
│   │   ├── stats.py                   # /api/stats aggregation endpoints (current-season scoped)
│   │   ├── access.py                  # /api/access handshake & revocation endpoints
│   │   └── coach.py                   # /api/coach roster, search, athlete view & comparison endpoints
│   ├── migrations/                    # Flask-Migrate / Alembic versioned scripts
│   └── requirements.txt
└── frontend/
    ├── index.html                     # Viewport & accessibility base
    ├── package.json
    └── src/
        ├── index.css                  # Mobile-first Tour Green & Warm Cream stylesheet
        ├── services/
        │   └── api.js                 # Typed fetch wrappers with Bearer token
        ├── components/
        │   ├── AuthForm.jsx           # Login / Register (Player & Coach Invite)
        │   ├── StatsDashboard.jsx     # Aggregated KPI grid
        │   ├── RoundForm.jsx          # Create & Edit round form + inline Course setup
        │   ├── RoundList.jsx          # Round history cards (supports readOnly mode)
        │   ├── PerformanceCharts.jsx  # Score vs Par Control Chart & GIR/Putts Bar Chart
        │   ├── CoachDashboard.jsx     # Athlete search + active roster cards
        │   ├── AthleteDetail.jsx      # Read-only athlete view (/coach/athletes/:athleteId)
        │   ├── CoachCompare.jsx       # Dynamic multi-athlete comparison canvas (/coach/compare)
        │   └── AccessPage.jsx         # Handshake requests & access management (/access)
        └── App.jsx                    # BrowserRouter, Routes, NavLink header & auth state
```