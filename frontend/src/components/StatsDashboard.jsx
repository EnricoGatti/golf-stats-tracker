export default function StatsDashboard({ stats }) {
  if (!stats) return null;

  const formatToPar = (val) => {
    if (val === null || val === undefined) return "—";
    if (val === 0) return "E";
    return val > 0 ? `+${val}` : `${val}`;
  };

  const formatOneDecimal = (val) => {
    if (val === null || val === undefined) return "—";
    return Number(val).toFixed(1).replace(/\.0$/, "");
  };

  return (
    <section aria-label="Performance Overview" className="panel panel-bannered">
      <div className="panel-banner-header">
        <h2>Season Overview</h2>
      </div>
      <div className="panel-banner-body">
        <div className="kpi-grid">
          <article className="kpi-card">
            <span className="kpi-label">Rounds Played</span>
            <span className="kpi-value">{stats.total_rounds}</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Scoring Average</span>
            <span className="kpi-value">
              {formatToPar(stats.avg_score_to_par)}
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Best Round</span>
            <span className="kpi-value">
              {stats.best_round
                ? `${stats.best_round.total_score} (${formatToPar(stats.best_round.score_to_par)})`
                : "—"}
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Fairways (FIR %)</span>
            <span className="kpi-value">
              {stats.fir_percentage !== null && stats.fir_percentage !== undefined
                ? `${stats.fir_percentage}%`
                : "—"}
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Greens (GIR)</span>
            <span className="kpi-value">
              {stats.avg_gir !== null && stats.avg_gir !== undefined
                ? `${formatOneDecimal(stats.avg_gir)}/18`
                : "—"}
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Putts / Round</span>
            <span className="kpi-value">{stats.putts_per_round ?? "—"}</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Putts / GIR</span>
            <span className="kpi-value">{stats.putts_per_gir ?? "—"}</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Penalties / Round</span>
            <span className="kpi-value">{stats.avg_penalties ?? "—"}</span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Scrambling (Up &amp; Down)</span>
            <span className="kpi-value">
              {stats.scrambling_percentage !== null ? `${stats.scrambling_percentage}%` : "—"}
            </span>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">Sand Saves</span>
            <span className="kpi-value">
              {stats.sand_save_percentage !== null ? `${stats.sand_save_percentage}%` : "—"}
            </span>
          </article>
        </div>
      </div>
    </section>
  );
}