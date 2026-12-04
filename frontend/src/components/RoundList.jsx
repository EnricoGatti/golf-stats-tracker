export default function RoundList({ rounds, onEdit, onDelete }) {
  const formatToPar = (diff) => {
    if (diff === null || diff === undefined) return "";
    if (diff === 0) return "E";
    return diff > 0 ? `+${diff}` : `${diff}`;
  };

  return (
    <section className="panel">
      <h2>Round History</h2>
      {rounds.length === 0 ? (
        <p>No rounds logged yet. Add your first round above.</p>
      ) : (
        <div className="rounds-list">
          {rounds.map((r) => (
            <article key={r.id} className="round-item">
              <div>
                <strong>
                  {r.date} — {r.course_name}
                </strong>{" "}
                <span>
                  | Score: <strong>{r.total_score}</strong> ({formatToPar(r.score_to_par)})
                </span>
                <div className="round-meta">
                  {r.tees && <span>Tees: {r.tees}</span>}
                  {r.fairways_hit !== null && (
                    <span>
                      FIR: {r.fairways_hit}/{r.total_fairways}
                    </span>
                  )}
                  {r.greens_in_regulation !== null && (
                    <span>GIR: {r.greens_in_regulation}/18</span>
                  )}
                  {r.total_putts !== null && <span>Putts: {r.total_putts}</span>}
                  <span>Penalties: {r.penalties}</span>
                  {r.up_and_downs_attempts !== null && (
                    <span>
                      U&D: {r.up_and_downs_made ?? 0}/{r.up_and_downs_attempts}
                    </span>
                  )}
                  {r.sand_saves_attempts !== null && (
                    <span>
                      Sand: {r.sand_saves_made ?? 0}/{r.sand_saves_attempts}
                    </span>
                  )}
                </div>
                {r.notes && <p style={{ margin: "0.35rem 0 0", fontSize: "0.9rem" }}>{r.notes}</p>}
              </div>

              <div className="btn-group">
                <button type="button" className="btn" onClick={() => onEdit(r)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger" onClick={() => onDelete(r.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}