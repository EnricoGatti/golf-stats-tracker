# Golf Stats Tracker — Project Architecture & Technical Specification

## 1. Project Overview & Goals
**Golf Stats Tracker** is a full-stack web application designed for competitive golfers to log, monitor, and analyze their on-course performance over time.

### Core Objectives
* **User Management:** Secure registration and authentication for competitive players.
* **Round Logging:** Structured recording of golf rounds (course details, date, total score, par, fairways in regulation, greens in regulation, putts, penalties, etc.).
* **Performance Analytics:** Aggregation and visualization of key competitive golf metrics (scoring average, FIR %, GIR %, putts per round/GIR, trends over time).
* **Language Convention:** All codebase identifiers (database tables, columns, API routes, variables) and the entire User Interface (UI) are strictly in **English**.

---

## 2. System Architecture (3-Tier Decoupled)
The application follows a decoupled **3-Tier Architecture** separating presentation, business logic, and data persistence:

1. **Presentation Layer (Frontend):**
   * **Tech Stack:** React (Single Page Application), HTML5, CSS3 (Mobile-First responsive design using Flexbox, Grid, and fluid typography).
   * **State Management:** Stateless backend communication; all conversational/UI state (multi-step round entry forms, active filters, authentication token) is managed client-side via React State (`useState`, `useEffect`) and client storage.
   * **Communication:** Asynchronous non-blocking HTTP requests (`fetch` API with `async/await`) exchanging JSON payloads.

2. **Application / Business Logic Layer (Backend):**
   * **Tech Stack:** Python 3, Flask, Flask-SQLAlchemy, Flask-Migrate (Alembic), `werkzeug.security` (password hashing).
   * **API Design:** Purely **stateless RESTful API** under the `/api` prefix. Endpoints respect HTTP semantics (`GET`, `POST`, `PUT`, `DELETE`), idempotency rules, and standard HTTP status codes (`200`, `201`, `400`, `401`, `404`).

3. **Data Layer (Database):**
   * **Tech Stack:** SQLite (`sqlite:///golf_tracker.db`) accessed via SQLAlchemy ORM (`DeclarativeBase` / `db.Model` with typed `Mapped` columns).
   * **Schema Versioning:** Managed exclusively via Alembic migrations (`flask db migrate` / `flask db upgrade`), tracked in Git alongside application code (excluding the `.db` file itself via `.gitignore`).

---

## 3. Course Knowledge & Technical Constraints Applied
The implementation strictly adheres to the concepts and best practices covered in the *Tecnologie Web* course:
* **HTTP & Security (L03, L12, Lab10):** Stateless request-response cycle, proper status codes, CORS configuration, password hashing (`generate_password_hash` / `check_password_hash`), and token-based route protection.
* **Semantic HTML & Responsive CSS (L04, L05, L15):** Mobile-first approach (`<meta name="viewport">`), accessible forms (`<label>` associations, native HTML5 validation), semantic tags (`<header>`, `<main>`, `<nav>`, `<section>`).
* **JavaScript & React SPA (L06–L08, L11, L14):** Component-based architecture, unidirectional data flow, event-driven UI updates, and asynchronous JSON fetching.
* **State Management (L13):** Strict separation between *Stateless/Idempotent* read operations and *Stateful/Non-Idempotent* mutations; multi-step round creation handled in React state before a single atomic `POST /api/rounds` request.
* **ORM & Database Migrations (Lab10):** Zero raw SQL strings (preventing SQL injection), type-safe model definitions (`Mapped[...]`), relational integrity via `ForeignKey` and `relationship()`, and schema evolution through `Flask-Migrate`.

---

## 4. Data Model (Draft Schema)

users (1) ──────< (N) rounds (N) >────── (1) courses

### `users` Table
* `id`: `Mapped[int]` (Primary Key)
* `username`: `Mapped[str]` (Unique, Not Null)
* `email`: `Mapped[str]` (Unique, Not Null)
* `password_hash`: `Mapped[str]` (Not Null)
* `created_at`: `Mapped[datetime]`
* **Relationships:** `rounds: Mapped[list["Round"]] = db.relationship(back_populates="player", cascade="all, delete-orphan")`

### `rounds` Table
* `id`: `Mapped[int]` (Primary Key)
* `user_id`: `Mapped[int]` (Foreign Key -> `users.id`, Not Null)
* `course_id`: `Mapped[int]` (Foreign Key -> `courses.id`, Not Null)
* `date`: `Mapped[date]` (Not Null)
* `tees`: `Mapped[str | None]` (e.g., Championship, White, Yellow)
* `total_score`: `Mapped[int]` (Gross strokes, Not Null)
* `hole_scores`: `Mapped[list[int]]`
* `fairways_hit`: `Mapped[int | None]` (FIR count)
* `greens_in_regulation`: `Mapped[int | None]` (GIR count, 0–18)
* `up_and_downs_made`: `Mapped[int | None]`
* `up_and_downs_attempts`: `Mapped[int | None]`
* `sand_saves_made`: `Mapped[int | None]`
* `sand_saves_attempts`: `Mapped[int | None]`
* `total_putts`: `Mapped[int | None]`
* `penalties`: `Mapped[int]` (Default: 0)
* `notes`: `Mapped[str | None]`
* **Relationships:** `player: Mapped["User"] = db.relationship(back_populates="rounds")`
* **Relationships:** `course: Mapped["Course"] = db.relationship(back_populates="rounds")`

### `courses` Table
* `id`: `Mapped[int]` (Primary Key)
* `name`: `Mapped[str]` (Unique, Not Null)
* `par`: `Mapped[int]` (Default: 72)
* `hole_pars`: `Mapped[list[int]]`
* `total_fairways`: `Mapped[int]` (Default: 14) (Usually 14 on par 72)
* `course_rating`: `Mapped[float | None]`
* `slope_rating`: `Mapped[int | None]`
* **Relationships:** `rounds: Mapped[list["Round"]] = db.relationship(back_populates="course")`

---

## 5. REST API Endpoints (Draft)

### Authentication (`/api/auth`)
* `POST /api/auth/register` — Create a new golfer account (returns `201 Created`).
* `POST /api/auth/login` — Authenticate credentials and return auth token + user profile (`200 OK` / `401 Unauthorized`).
* `GET /api/auth/me` — Retrieve current authenticated user profile (`200 OK`).

### Rounds (`/api/rounds`)
* `GET /api/rounds` — List all rounds for the authenticated golfer, ordered by date descending (`200 OK`).
* `POST /api/rounds` — Log a new round (`201 Created` / `400 Bad Request`).
* `GET /api/rounds/<int:round_id>` — Retrieve details of a single round (`200 OK` / `404 Not Found`).
* `PUT /api/rounds/<int:round_id>` — Update an existing round (`200 OK`).
* `DELETE /api/rounds/<int:round_id>` — Delete a round (`204 No Content` / `200 OK`).

### Courses (`/api/courses`)
* `GET /api/courses` - Lists all courses
* `GET /api/courses/<int:course_id>` - Retrieve details of a course (`200 OK` / `404 Not Found`).
* `POST /api/courses` - Log a new course (`201 Created` / `400 Bad Request`).

### Statistics (`/api/stats`)
* `GET /api/stats/summary` — Compute aggregated KPIs for the authenticated golfer (Scoring Average, Score vs Par, FIR %, GIR %, Putts/Round, Putts/GIR, Best Round, Scrambling %, Sand Save %, trend) (`200 OK`).

---

## 6. Repository Structure
```text
golf-stats-tracker/
├── PROJECT_SPEC.md
├── .gitignore                         # Must ignore .venv/, node_modules/, instance/*.db
├── backend/
│   ├── app.py                         # Flask app factory/config, CORS, Blueprint registration
│   ├── models.py                      # SQLAlchemy models (User, Round, Course)
│   ├── seed.py                        # Script to generate demo data
│   ├── routes/
│   │   ├── auth.py                    # /api/auth endpoints
│   │   ├── rounds.py                  # /api/rounds CRUD endpoints
│   │   ├── courses.py                 # /api/courses endpoints
│   │   └── stats.py                   # /api/stats aggregation endpoints
│   ├── migrations/                    # Flask-Migrate / Alembic versioned scripts
│   └── requirements.txt
└── frontend/
    ├── index.html                     # Viewport & SEO/accessibility base
    ├── package.json
    └── src/
        ├── services/                  # API fetch wrappers (api.js)
        ├── components/                # Navbar, StatCard, RoundForm, RoundList, Charts
        │   ├── AuthForm.jsx           # Authentication Form Page
        │   ├── StatsDashboard.jsx     # Stats Dashboard Page
        │   ├── RoundForm.jsx          # Round Form Page
        │   ├── RoundList.jsx          # Round List Page
        │   └── PerformanceCharts.jsx  # Performance Charts Page
        ├── pages/                     # Login, Register, Dashboard, RoundsHistory, AddRound
        └── App.jsx                    # Routing & auth state