import { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from "react-router";
import { api } from "./services/api";
import AuthForm from "./components/AuthForm";
import StatsDashboard from "./components/StatsDashboard";
import RoundForm from "./components/RoundForm";
import RoundList from "./components/RoundList";
import PerformanceCharts from "./components/PerformanceCharts";

function AppContent() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [courses, setCourses] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [stats, setStats] = useState(null);
  const navigate = useNavigate();

  const loadCourses = useCallback(async () => {
    const data = await api.getCourses();
    setCourses(data);
  }, []);

  const loadUserData = useCallback(async () => {
    const [roundsData, statsData] = await Promise.all([
      api.getRounds(),
      api.getStatsSummary(),
    ]);
    setRounds(roundsData);
    setStats(statsData);
  }, []);

  useEffect(() => {
    async function init() {
      const token = localStorage.getItem("token");
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const { user: me } = await api.getMe();
        setUser(me);
        await Promise.all([loadCourses(), loadUserData()]);
      } catch {
        localStorage.removeItem("token");
      } finally {
        setCheckingAuth(false);
      }
    }
    init();
  }, [loadCourses, loadUserData]);

  async function handleAuthSuccess(loggedUser) {
    setUser(loggedUser);
    await Promise.all([loadCourses(), loadUserData()]);
    navigate("/");
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
    setRounds([]);
    setStats(null);
    navigate("/login");
  }

  async function handleRoundSaved() {
    await loadUserData();
    navigate("/");
  }

  async function handleDeleteClick(roundId) {
    if (!window.confirm("Delete this round?")) return;
    await api.deleteRound(roundId);
    await loadUserData();
  }

  if (checkingAuth) {
    return <main className="app-main"><p>Loading...</p></main>;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-brand">Golf Stats Tracker</h1>
        {user && (
          <nav className="app-nav" aria-label="Main navigation">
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
            <span>@{user.username}</span>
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
        ) : (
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
                  onCourseCreated={loadCourses}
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
                  onCourseCreated={loadCourses}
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