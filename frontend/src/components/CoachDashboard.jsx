import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import { api } from "../services/api";

export default function CoachDashboard({ onAccessUpdated }) {
  const [athletes, setAthletes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Player Search State
  const [searchUsername, setSearchUsername] = useState("");
  const [searchClub, setSearchClub] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [sendingTo, setSendingTo] = useState(null);

  const loadInitialData = useCallback(async () => {
    try {
      setError("");
      const [athletesData, coursesData] = await Promise.all([
        api.getActiveAthletes(),
        api.getCourses(),
      ]);
      setAthletes(athletesData);
      setCourses(coursesData || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  async function handleSearch(e) {
    e.preventDefault();
    setSearching(true);
    setError("");
    try {
      const results = await api.searchPlayers(searchUsername.trim(), searchClub);
      setSearchResults(results);
      setHasSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  async function handleSendRequest(playerId) {
    setSendingTo(playerId);
    setError("");
    try {
      await api.sendCoachingRequest(playerId);
      setSearchResults((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, link_status: "pending" } : p))
      );
      if (onAccessUpdated) {
        const accessData = await api.get();
        onAccessUpdated(accessData.unread_count || 0);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingTo(null);
    }
  }

  async function handleRemoveAthlete(playerId, username) {
    if (!window.confirm(`Remove @${username} from your active roster?`)) return;
    try {
      await api.removeAthlete(playerId);
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  const formatToPar = (val) => {
    if (val === null || val === undefined) return "—";
    if (val === 0) return "E";
    return val > 0 ? `+${val}` : `${val}`;
  };

  return (
    <>
      {error && <p className="error-msg">{error}</p>}

      {/* Invite / Search Athletes Panel */}
      <section className="panel panel-bannered">
        <div className="panel-banner-header">
          <h2>Find &amp; Invite Athletes</h2>
        </div>
        <div className="panel-banner-body">
          <form onSubmit={handleSearch} className="form-grid">
            <div className="field">
              <label htmlFor="search-username">Player Username</label>
              <input
                id="search-username"
                type="text"
                placeholder="e.g. rory_club"
                value={searchUsername}
                onChange={(e) => setSearchUsername(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="search-club">Home Golf Club</label>
              <select
                id="search-club"
                value={searchClub}
                onChange={(e) => setSearchClub(e.target.value)}
              >
                <option value="">-- All Clubs --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="btn-group form-full">
              <button type="submit" className="btn btn-primary" disabled={searching}>
                {searching ? "Searching..." : "Search Players"}
              </button>
              {hasSearched && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setSearchUsername("");
                    setSearchClub("");
                    setSearchResults([]);
                    setHasSearched(false);
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {hasSearched && (
            <div className="stack-list" style={{ marginTop: "1rem" }}>
              {searchResults.length === 0 ? (
                <p className="muted-text">No players found matching your search criteria.</p>
              ) : (
                searchResults.map((p) => (
                  <article key={p.id} className="list-card">
                    <div>
                      <strong>@{p.username}</strong>
                      {p.home_club && <div className="muted-text">Club: {p.home_club}</div>}
                    </div>
                    <div>
                      {p.link_status === "active" && (
                        <span className="status-pill status-active">Active Athlete</span>
                      )}
                      {p.link_status === "pending" && (
                        <span className="status-pill status-pending">Request Pending</span>
                      )}
                      {(p.link_status === "none" || p.link_status === "declined") && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={sendingTo === p.id}
                          onClick={() => handleSendRequest(p.id)}
                        >
                          {sendingTo === p.id ? "Sending..." : "Send Request"}
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* Active Roster */}
      <section className="panel panel-bannered">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "1rem",
          }} className="panel-banner-header"
        >
          <h2 style={{ margin: 0 }}>My Active Roster ({athletes.length} athletes)</h2>
          {athletes.length >= 2 && (
            <Link to="/coach/compare" className="btn btn-primary">
              Compare Athletes
            </Link>
          )}
        </div>

        <div className="panel-banner-body">
          {loading ? (
            <p>Loading roster...</p>
          ) : athletes.length === 0 ? (
            <p className="empty-state">
              No active athletes yet. Search for players above and send a coaching request.
            </p>
          ) : (
            <div className="athlete-grid">
              {athletes.map(({ player, stats_preview }) => (
                <article key={player.id} className="athlete-card">
                  <div className="athlete-card-top">
                    <div>
                      <h3 style={{ margin: 0 }}>@{player.username}</h3>
                      <small className="muted-text">
                        {player.home_club || "No home club specified"}
                      </small>
                    </div>
                    <span className="status-pill status-active">
                      {stats_preview.total_rounds} Rounds
                    </span>
                  </div>

                  <div className="athlete-mini-kpis">
                    <div>
                      <span className="kpi-label">Scoring Avg</span>
                      <strong>{stats_preview.scoring_average ?? "—"}</strong>
                    </div>
                    <div>
                      <span className="kpi-label">vs Par</span>
                      <strong>{formatToPar(stats_preview.avg_score_to_par)}</strong>
                    </div>
                    <div>
                      <span className="kpi-label">FIR %</span>
                      <strong>
                        {stats_preview.fir_percentage !== null
                          ? `${stats_preview.fir_percentage}%`
                          : "—"}
                      </strong>
                    </div>
                    <div>
                      <span className="kpi-label">GIR %</span>
                      <strong>
                        {stats_preview.gir_percentage !== null
                          ? `${stats_preview.gir_percentage}%`
                          : "—"}
                      </strong>
                    </div>
                  </div>

                  <div className="btn-group" style={{ marginTop: "auto" }}>
                    <Link
                      to={`/coach/athletes/${player.id}`}
                      className="btn btn-primary"
                      style={{ flex: 1, textAlign: "center" }}
                    >
                      Open Dashboard
                    </Link>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleRemoveAthlete(player.id, player.username)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}