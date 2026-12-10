import { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from "react-router";
import { api } from "./services/api";
import AuthForm from "./components/AuthForm";
import StatsDashboard from "./components/StatsDashboard";
import RoundForm from "./components/RoundForm";
import RoundList from "./components/RoundList";
import PerformanceCharts from "./components/PerformanceCharts";
import AccessPage from "./components/AccessPage.jsx";
import CoachDashboard from "./components/CoachDashboard";
import AthleteDetail from "./components/AthleteDetail";
import CoachCompare from "./components/CoachCompare";

function AppContent() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [courses, setCourses] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [stats, setStats] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const loadAccessCount = useCallback(async () => {
  try {
    const accessData = await api.getAccess();
    setUnreadCount(accessData.unread_count || 0);
  } catch {
    setUnreadCount(0);
  }
}, []);

  const loadPlayerData = useCallback(async () => {
    const [coursesData, roundsData, statsData] = await Promise.all([
      api.getCourses(),
      api.getRounds(),
      api.getStatsSummary(),
    ]);
    setCourses(coursesData);
    setRounds(roundsData);
    setStats(statsData);
  }, []);

  const hydrateUserSession = useCallback(
    async (me) => {
      setUser(me);
      if (me.role === "player") {
        await Promise.all([loadPlayerData(), loadAccessCount()]);
      } else {
        await loadAccessCount();
      }
    },
    [loadPlayerData, loadAccessCount]
  );

  useEffect(() => {
    async function init() {
      const token = localStorage.getItem("token");
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const { user: me } = await api.getMe();
        await hydrateUserSession(me);
      } catch {
        localStorage.removeItem("token");
      } finally {
        setCheckingAuth(false);
      }
    }
    init();
  }, [hydrateUserSession]);

  async function handleAuthSuccess(loggedUser) {
    await hydrateUserSession(loggedUser);
    navigate("/");
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
    setRounds([]);
    setStats(null);
    setUnreadCount(0);
    navigate("/login");
  }

  async function handleRoundSaved() {
    await loadPlayerData();
    navigate("/");
  }

  async function handleDeleteClick(roundId) {
    if (!window.confirm("Delete this round?")) return;
    await api.deleteRound(roundId);
    await loadPlayerData();
  }

  if (checkingAuth) {
    return (
      <main className="app-main">
        <p>Loading...</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-brand">Golf Stats Tracker</h1>
        {user && (
          <nav className="app-nav" aria-label="Main navigation">
            {user.role === "player" ? (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `btn ${isActive ? "btn-primary" : ""}`}
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/rounds/new"
                  className={({ isActive }) => `btn ${isActive ? "btn-primary" : ""}`}
                >
                  + Log Round
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `btn ${isActive ? "btn-primary" : ""}`}
                >
                  Roster
                </NavLink>
                <NavLink
                  to="/coach/compare"
                  className={({ isActive }) => `btn ${isActive ? "btn-primary" : ""}`}
                >
                  Compare
                </NavLink>
              </>
            )}

            <NavLink
              to="/access"
              className={({ isActive }) => `btn ${isActive ? "btn-primary" : ""}`}
            >
              Access
              {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
            </NavLink>

            <span className="user-pill">
              @{user.username} ({user.role})
            </span>

            <button type="button" className="btn" onClick={handleLogout}>
              Logout
            </button>
          </nav>
        )}
      </header>

      <main className="app-main">
        {!user ? (
          <Routes>
            <Route path="/login" element={<AuthForm onAuthSuccess={handleAuthSuccess} />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        ) : user.role === "player" ? (
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <StatsDashboard stats={stats} />
                  <PerformanceCharts trend={stats?.trend} />
                  <RoundList
                    rounds={rounds}
                    onEdit={(round) => navigate(`/rounds/${round.id}/edit`)}
                    onDelete={handleDeleteClick}
                  />
                </>
              }
            />
            <Route
              path="/rounds/new"
              element={
                <RoundForm
                  courses={courses}
                  rounds={rounds}
                  onSaved={handleRoundSaved}
                  onCourseCreated={loadPlayerData}
                />
              }
            />
            <Route
              path="/rounds/:roundId/edit"
              element={
                <RoundForm
                  courses={courses}
                  rounds={rounds}
                  onSaved={handleRoundSaved}
                  onCourseCreated={loadPlayerData}
                />
              }
            />
            <Route
              path="/access"
              element={
                <AccessPage
                  user={user}
                  onAccessUpdated={setUnreadCount}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route
              path="/"
              element={<CoachDashboard onAccessUpdated={setUnreadCount} />}
            />
            <Route path="/coach/athletes/:athleteId" element={<AthleteDetail />} />
            <Route path="/coach/compare" element={<CoachCompare />} />
            <Route
              path="/access"
              element={
                <AccessPage
                  user={user}
                  onAccessUpdated={setUnreadCount}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}