import { useState, useEffect, useCallback } from "react";
import { api } from "./services/api";
import AuthForm from "./components/AuthForm";
import StatsDashboard from "./components/StatsDashboard";
import RoundForm from "./components/RoundForm";
import RoundList from "./components/RoundList";
import PerformanceCharts from "./components/PerformanceCharts";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [courses, setCourses] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'log'
  const [editingRound, setEditingRound] = useState(null);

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
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
    setRounds([]);
    setStats(null);
    setEditingRound(null);
  }

  async function handleRoundSaved() {
    setEditingRound(null);
    await loadUserData();
    setActiveTab("dashboard");
  }

  function handleEditClick(round) {
    setEditingRound(round);
    setActiveTab("log");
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
            <button
              type="button"
              className={`btn ${activeTab === "dashboard" ? "btn-primary" : ""}`}
              onClick={() => {
                setEditingRound(null);
                setActiveTab("dashboard");
              }}
            >
              Dashboard
            </button>
            <button
              type="button"
              className={`btn ${activeTab === "log" ? "btn-primary" : ""}`}
              onClick={() => {
                setEditingRound(null);
                setActiveTab("log");
              }}
            >
              + Log Round
            </button>
            <span>@{user.username}</span>
            <button type="button" className="btn" onClick={handleLogout}>
              Logout
            </button>
          </nav>
        )}
      </header>

      <main className="app-main">
        {!user ? (
          <AuthForm onAuthSuccess={handleAuthSuccess} />
        ) : activeTab === "log" ? (
          <RoundForm
            courses={courses}
            onSaved={handleRoundSaved}
            onCourseCreated={loadCourses}
            editingRound={editingRound}
            onCancelEdit={() => {
              setEditingRound(null);
              setActiveTab("dashboard");
            }}
          />
        ) : (
          <>
            <StatsDashboard stats={stats} />
            <PerformanceCharts trend={stats?.trend} />
            <RoundList
              rounds={rounds}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
            />
          </>
        )}
      </main>
    </div>
  );
}