import { useState, useEffect, useCallback } from "react";
import { api } from "../services/api";

export default function AccessPage({ user, onAccessUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError("");
      const res = await api.getAccess();
      setData(res);
      if (onAccessUpdated) {
        onAccessUpdated(res.unread_count || 0);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onAccessUpdated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRespond(linkId, action) {
    setBusyId(linkId);
    setError("");
    try {
      await api.respondToRequest(linkId, action);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(coachId) {
    if (!window.confirm("Revoke this coach's access to your stats?")) return;
    setBusyId(coachId);
    setError("");
    try {
      await api.revokeCoachAccess(coachId);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <section className="panel">
        <p>Loading access settings...</p>
      </section>
    );
  }

  return (
    <section className="panel panel-bannered">
      <div className="panel-banner-header">
        <h2>Coaching Access Management</h2>
      </div>
      <div className="panel-banner-body">
        {error && <p className="error-msg">{error}</p>}

        {user.role === "player" ? (
          <>
            <h3>Pending Coaching Requests</h3>
            {!data?.pending_requests?.length ? (
              <p className="muted-text">No pending coaching requests.</p>
            ) : (
              <div className="stack-list">
                {data.pending_requests.map((req) => (
                  <article key={req.id} className="list-card">
                    <div>
                      <strong>@{req.coach_username}</strong>
                      {req.coach_certification && <span> — {req.coach_certification}</span>}
                      {req.coach_home_club && (
                        <div className="muted-text">Club: {req.coach_home_club}</div>
                      )}
                      <div className="muted-text">
                        Requested read-only access to your rounds and statistics.
                      </div>
                    </div>
                    <div className="btn-group">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req.id, "accept")}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req.id, "decline")}
                      >
                        Decline
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <h3 style={{ marginTop: "1.5rem" }}>Authorized Coaches</h3>
            {!data?.active_coaches?.length ? (
              <p className="muted-text">You have not authorized any coach yet.</p>
            ) : (
              <div className="stack-list">
                {data.active_coaches.map((link) => (
                  <article key={link.id} className="list-card">
                    <div>
                      <strong>@{link.coach_username}</strong>
                      {link.coach_certification && <span> — {link.coach_certification}</span>}
                      {link.coach_home_club && (
                        <div className="muted-text">Club: {link.coach_home_club}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === link.coach_id}
                      onClick={() => handleRevoke(link.coach_id)}
                    >
                      Revoke Access
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <h3>Sent Athlete Requests</h3>
            {!data?.requests?.length ? (
              <p className="muted-text">You haven&apos;t sent any coaching requests yet.</p>
            ) : (
              <div className="stack-list">
                {data.requests.map((req) => (
                  <article key={req.id} className="list-card">
                    <div>
                      <strong>@{req.player_username}</strong>
                      {req.player_home_club && (
                        <span className="muted-text"> ({req.player_home_club})</span>
                      )}
                    </div>
                    <span className={`status-pill status-${req.status}`}>
                      {req.status.toUpperCase()}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}