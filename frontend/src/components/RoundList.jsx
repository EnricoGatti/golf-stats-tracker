import { useMemo } from "react";

export default function RoundList({ rounds, onEdit, onDelete }) {
  const formatToPar = (diff) => {
    if (diff === null || diff === undefined) return "";
    if (diff === 0) return "E";
    return diff > 0 ? `+${diff}` : `${diff}`;
  };

  // Compute mean and standard deviation across the player's logged rounds
  const baselines = useMemo(() => {
    const calcStats = (values, minStd) => {
      const valid = values.filter((v) => v !== null && v !== undefined && !Number.isNaN(v));
      if (valid.length === 0) return null;
      const mean = valid.reduce((acc, v) => acc + v, 0) / valid.length;
      const variance =
        valid.length > 1
          ? valid.reduce((acc, v) => acc + (v - mean) ** 2, 0) / valid.length
          : 0;
      const std = Math.max(Math.sqrt(variance), minStd);
      return { mean, std };
    };

    return {
      scoreToPar: calcStats(
        rounds.map((r) => r.score_to_par),
        2.0
      ),
      firPct: calcStats(
        rounds.map((r) =>
          r.fairways_hit !== null && r.total_fairways > 0
            ? (r.fairways_hit / r.total_fairways) * 100
            : null
        ),
        8.0
      ),
      girPct: calcStats(
        rounds.map((r) =>
          r.greens_in_regulation !== null ? (r.greens_in_regulation / 18) * 100 : null
        ),
        8.0
      ),
      putts: calcStats(
        rounds.map((r) => r.total_putts),
        1.5
      ),
      penalties: calcStats(
        rounds.map((r) => r.penalties ?? 0),
        0.6
      ),
      udPct: calcStats(
        rounds.map((r) =>
          r.up_and_downs_attempts > 0
            ? ((r.up_and_downs_made ?? 0) / r.up_and_downs_attempts) * 100
            : null
        ),
        12.0
      ),
      sandPct: calcStats(
        rounds.map((r) =>
          r.sand_saves_attempts > 0
            ? ((r.sand_saves_made ?? 0) / r.sand_saves_attempts) * 100
            : null
        ),
        12.0
      ),
    };
  }, [rounds]);

  // Maps value relative to player's seasonal mean ± 1.5 std (0 = Red, 0.5 = Neutral Amber, 1 = Green)
  const getPersonalBadgeStyle = (value, baseline, invert = false) => {
    if (
      value === null ||
      value === undefined ||
      Number.isNaN(value) ||
      !baseline
    ) {
      return {
        backgroundColor: "#f3efe6",
        color: "#5c584f",
      };
    }

    let z = (value - baseline.mean) / baseline.std;
    if (invert) z = -z;

    // Clamp z-score to [-1.5, +1.5] and normalize to [0, 1]
    const ratio = Math.max(0, Math.min(1, (z + 1.5) / 3));

    // Hue: 0 (Red) -> 52 (Warm Yellow/Neutral at player's mean) -> 142 (Green)
    const hue = Math.round(ratio * 142);
    return {
      backgroundColor: `hsl(${hue}, 78%, 90%)`,
      color: `hsl(${hue}, 78%, 22%)`,
    };
  };

  const getTeeClass = (tees) => {
    if (!tees) return "tee-default";
    const normalized = tees.trim().toLowerCase();
    if (normalized.includes("red")) return "tee-red";
    if (normalized.includes("blue")) return "tee-blue";
    if (normalized.includes("yellow")) return "tee-yellow";
    if (normalized.includes("white")) return "tee-white";
    if (normalized.includes("champ") || normalized.includes("black")) return "tee-black";
    return "tee-default";
  };

  return (
    <section className="panel">
      <h2>Round History</h2>
      {rounds.length === 0 ? (
        <p className="empty-state">No rounds logged yet. Add your first round above.</p>
      ) : (
        <div className="rounds-list">
          {rounds.map((r) => {
            const firPct =
              r.fairways_hit !== null && r.total_fairways > 0
                ? (r.fairways_hit / r.total_fairways) * 100
                : null;
            const girPct =
              r.greens_in_regulation !== null ? (r.greens_in_regulation / 18) * 100 : null;
            const udPct =
              r.up_and_downs_attempts > 0
                ? ((r.up_and_downs_made ?? 0) / r.up_and_downs_attempts) * 100
                : null;
            const sandPct =
              r.sand_saves_attempts > 0
                ? ((r.sand_saves_made ?? 0) / r.sand_saves_attempts) * 100
                : null;

            return (
              <article key={r.id} className="round-item">
                <div className="round-main">
                  <div className="round-header">
                    <span className="round-date">{r.date}</span>
                    <strong className="round-course">{r.course_name}</strong>
                    {r.tees && (
                      <span className={`tee-tag ${getTeeClass(r.tees)}`}>{r.tees} Tees</span>
                    )}
                  </div>

                  <div className="round-tiles">
                    {/* Highlighted Score Tile */}
                    <div className="stat-tile stat-tile-score">
                      <div className="stat-tile-head">SCORE</div>
                      <div
                        className="stat-tile-body"
                        style={getPersonalBadgeStyle(
                          r.score_to_par,
                          baselines.scoreToPar,
                          true
                        )}
                      >
                        {r.total_score}{" "}
                        <span className="score-rel">({formatToPar(r.score_to_par)})</span>
                      </div>
                    </div>

                    {r.fairways_hit !== null && (
                      <div className="stat-tile">
                        <div className="stat-tile-head">FIR</div>
                        <div
                          className="stat-tile-body"
                          style={getPersonalBadgeStyle(firPct, baselines.firPct)}
                        >
                          {r.fairways_hit}/{r.total_fairways}
                        </div>
                      </div>
                    )}

                    {r.greens_in_regulation !== null && (
                      <div className="stat-tile">
                        <div className="stat-tile-head">GIR</div>
                        <div
                          className="stat-tile-body"
                          style={getPersonalBadgeStyle(girPct, baselines.girPct)}
                        >
                          {r.greens_in_regulation}/18
                        </div>
                      </div>
                    )}

                    {r.total_putts !== null && (
                      <div className="stat-tile">
                        <div className="stat-tile-head">PUTTS</div>
                        <div
                          className="stat-tile-body"
                          style={getPersonalBadgeStyle(r.total_putts, baselines.putts, true)}
                        >
                          {r.total_putts}
                        </div>
                      </div>
                    )}

                    <div className="stat-tile">
                      <div className="stat-tile-head">PENALTIES</div>
                      <div
                        className="stat-tile-body"
                        style={getPersonalBadgeStyle(
                          r.penalties ?? 0,
                          baselines.penalties,
                          true
                        )}
                      >
                        {r.penalties ?? 0}
                      </div>
                    </div>

                    {r.up_and_downs_attempts !== null && (
                      <div className="stat-tile">
                        <div className="stat-tile-head">U&amp;D</div>
                        <div
                          className="stat-tile-body"
                          style={getPersonalBadgeStyle(udPct, baselines.udPct)}
                        >
                          {r.up_and_downs_made ?? 0}/{r.up_and_downs_attempts}
                        </div>
                      </div>
                    )}

                    {r.sand_saves_attempts !== null && (
                      <div className="stat-tile">
                        <div className="stat-tile-head">SAND</div>
                        <div
                          className="stat-tile-body"
                          style={getPersonalBadgeStyle(sandPct, baselines.sandPct)}
                        >
                          {r.sand_saves_made ?? 0}/{r.sand_saves_attempts}
                        </div>
                      </div>
                    )}
                  </div>

                  {r.notes && <p className="round-notes">{r.notes}</p>}
                </div>

                <div className="btn-group-actions">
                  <button
                    type="button"
                    className="btn btn-icon-tall"
                    onClick={() => onEdit(r)}
                    title="Edit round"
                    aria-label="Edit round"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger btn-icon-tall"
                    onClick={() => onDelete(r.id)}
                    title="Delete round"
                    aria-label="Delete round"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}