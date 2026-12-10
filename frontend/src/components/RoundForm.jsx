import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { api } from "../services/api";

const DEFAULT_PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];

export default function RoundForm({ courses, rounds = [], onSaved, onCourseCreated }) {
  const { roundId } = useParams();
  const navigate = useNavigate();
  const editingRound = roundId
    ? rounds.find((r) => String(r.id) === String(roundId)) || null
    : null;

  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [tees, setTees] = useState("Championship");
  const [holeScores, setHoleScores] = useState([...DEFAULT_PARS]);
  const [fairwaysHit, setFairwaysHit] = useState("");
  const [gir, setGir] = useState("");
  const [totalPutts, setTotalPutts] = useState("");
  const [udMade, setUdMade] = useState("");
  const [udAttempts, setUdAttempts] = useState("");
  const [ssMade, setSsMade] = useState("");
  const [ssAttempts, setSsAttempts] = useState("");
  const [penalties, setPenalties] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  // Quick add course toggle
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseHolePars, setNewCourseHolePars] = useState([...DEFAULT_PARS]);
  const [newCourseFairways, setNewCourseFairways] = useState(14);

  useEffect(() => {
    if (editingRound) {
      setCourseId(String(editingRound.course_id));
      setDate(editingRound.date);
      setTees(editingRound.tees || "");
      setHoleScores(
        editingRound.hole_scores && editingRound.hole_scores.length === 18
          ? [...editingRound.hole_scores]
          : [...(editingRound.course_hole_pars || DEFAULT_PARS)]
      );
      setFairwaysHit(editingRound.fairways_hit ?? "");
      setGir(editingRound.greens_in_regulation ?? "");
      setTotalPutts(editingRound.total_putts ?? "");
      setUdMade(editingRound.up_and_downs_made ?? "");
      setUdAttempts(editingRound.up_and_downs_attempts ?? "");
      setSsMade(editingRound.sand_saves_made ?? "");
      setSsAttempts(editingRound.sand_saves_attempts ?? "");
      setPenalties(editingRound.penalties ?? 0);
      setNotes(editingRound.notes || "");
    } else if (courses.length > 0 && !courseId) {
      const first = courses[0];
      setCourseId(String(first.id));
      setHoleScores([...(first.hole_pars || DEFAULT_PARS)]);
    }
  }, [editingRound, courses]);

  const selectedCourse = courses.find((c) => String(c.id) === String(courseId));
  const activeHolePars = selectedCourse?.hole_pars || DEFAULT_PARS;

  function handleCourseChange(newId) {
    setCourseId(newId);
    const found = courses.find((c) => String(c.id) === String(newId));
    if (found && !editingRound) {
      setHoleScores([...(found.hole_pars || DEFAULT_PARS)]);
    }
  }

  function handleHoleScoreChange(index, value) {
    const updated = [...holeScores];
    updated[index] = value === "" ? "" : Number(value);
    setHoleScores(updated);
  }

  function stepHoleScore(index, delta) {
    const current = Number(holeScores[index]) || activeHolePars[index] || 4;
    const next = Math.min(15, Math.max(1, current + delta));
    handleHoleScoreChange(index, next);
  }

  function handleNewCourseParChange(index, value) {
    const updated = [...newCourseHolePars];
    updated[index] = value === "" ? 4 : Number(value);
    setNewCourseHolePars(updated);
    setNewCourseFairways(updated.filter((p) => p >= 4).length);
  }

  function stepNewCoursePar(index, delta) {
    const current = Number(newCourseHolePars[index]) || 4;
    const next = Math.min(6, Math.max(3, current + delta));
    handleNewCourseParChange(index, next);
  }

  const outScore = holeScores.slice(0, 9).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const inScore = holeScores.slice(9, 18).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const grossTotal = outScore + inScore;
  const outPar = activeHolePars.slice(0, 9).reduce((a, b) => a + b, 0);
  const inPar = activeHolePars.slice(9, 18).reduce((a, b) => a + b, 0);
  const coursePar = outPar + inPar;
  const diffToPar = grossTotal - coursePar;
  const formattedDiff =
    diffToPar === 0 ? "E" : diffToPar > 0 ? `+${diffToPar}` : `${diffToPar}`;

  // TV broadcast scoring colors
  const getHoleDeltaClass = (score, par) => {
    const val = Number(score);
    if (!val) return "";
    const diff = val - par;
    if (diff <= -4) return "score-condor";
    if (diff === -3) return "score-albatross";
    if (diff === -2) return "score-eagle";
    if (diff === -1) return "score-birdie";
    if (diff === 1) return "score-bogey";
    if (diff >= 2) return "score-double";
    return "";
  };

  const getTotalBarClass = () => {
    if (diffToPar < 0) return "total-under-par";
    if (diffToPar > 0) return "total-over-par";
    return "total-even-par";
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (holeScores.some((s) => s === "" || Number(s) < 1)) {
      setError("Please enter a valid score for all 18 holes.");
      return;
    }

    const payload = {
      course_id: Number(courseId),
      date,
      tees,
      hole_scores: holeScores.map(Number),
      fairways_hit: fairwaysHit === "" ? null : Number(fairwaysHit),
      greens_in_regulation: gir === "" ? null : Number(gir),
      total_putts: totalPutts === "" ? null : Number(totalPutts),
      up_and_downs_made: udMade === "" ? null : Number(udMade),
      up_and_downs_attempts: udAttempts === "" ? null : Number(udAttempts),
      sand_saves_made: ssMade === "" ? null : Number(ssMade),
      sand_saves_attempts: ssAttempts === "" ? null : Number(ssAttempts),
      penalties: Number(penalties),
      notes,
    };

    try {
      if (editingRound) {
        await api.updateRound(editingRound.id, payload);
      } else {
        await api.createRound(payload);
        setHoleScores([...activeHolePars]);
        setFairwaysHit("");
        setGir("");
        setTotalPutts("");
        setUdMade("");
        setUdAttempts("");
        setSsMade("");
        setSsAttempts("");
        setPenalties(0);
        setNotes("");
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddCourse(e) {
    e.preventDefault();
    setError("");
    try {
      const created = await api.createCourse({
        name: newCourseName,
        hole_pars: newCourseHolePars.map(Number),
        total_fairways: Number(newCourseFairways),
      });
      setNewCourseName("");
      setNewCourseHolePars([...DEFAULT_PARS]);
      setShowNewCourse(false);
      await onCourseCreated();
      setCourseId(String(created.id));
      setHoleScores([...created.hole_pars]);
    } catch (err) {
      setError(err.message);
    }
  }

  const renderHoleCard = (score, idx) => {
    const par = activeHolePars[idx];
    const deltaClass = getHoleDeltaClass(score, par);
    return (
      <div key={idx} className={`hole-cell ${deltaClass}`}>
        <div className="hole-cell-top">
          <label htmlFor={`hole-${idx + 1}`}>H{idx + 1}</label>
          <small>Par {par}</small>
        </div>
        <div className="hole-stepper">
          <button
            type="button"
            className="step-btn"
            aria-label={`Decrease score hole ${idx + 1}`}
            onClick={() => stepHoleScore(idx, -1)}
          >
            −
          </button>
          <input
            id={`hole-${idx + 1}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={15}
            required
            value={score}
            onChange={(e) => handleHoleScoreChange(idx, e.target.value)}
          />
          <button
            type="button"
            className="step-btn"
            aria-label={`Increase score hole ${idx + 1}`}
            onClick={() => stepHoleScore(idx, 1)}
          >
            +
          </button>
        </div>
      </div>
    );
  };

  const renderNewCourseHoleCard = (parVal, idx) => (
    <div key={idx} className="hole-cell">
      <div className="hole-cell-top">
        <label htmlFor={`nc-par-${idx + 1}`}>H{idx + 1}</label>
      </div>
      <div className="hole-stepper">
        <button
          type="button"
          className="step-btn"
          aria-label={`Decrease par hole ${idx + 1}`}
          onClick={() => stepNewCoursePar(idx, -1)}
        >
          −
        </button>
        <input
          id={`nc-par-${idx + 1}`}
          type="number"
          inputMode="numeric"
          min={3}
          max={6}
          required
          value={parVal}
          onChange={(e) => handleNewCourseParChange(idx, e.target.value)}
        />
        <button
          type="button"
          className="step-btn"
          aria-label={`Increase par hole ${idx + 1}`}
          onClick={() => stepNewCoursePar(idx, 1)}
        >
          +
        </button>
      </div>
    </div>
  );

  return (
    <section className="panel panel-bannered">
      <div className="panel-banner-header">
        <h2>{editingRound ? "Edit Round" : "Log New Round"}</h2>
      </div>
      <div className="panel-banner-body">
        {error && <p className="error-msg">{error}</p>}

        {showNewCourse && (
          <form
            onSubmit={handleAddCourse}
            className="form-grid"
            style={{ marginBottom: "1rem", padding: "0.75rem", border: "1px dashed #999", borderRadius: "var(--radius-md)" }}
          >
            <div className="field">
              <label htmlFor="new-course-name">Course Name</label>
              <input
                id="new-course-name"
                type="text"
                required
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="new-course-fw">Total Fairways (0–18)</label>
              <input
                id="new-course-fw"
                type="number"
                min={0}
                max={18}
                required
                value={newCourseFairways}
                onChange={(e) => setNewCourseFairways(e.target.value)}
              />
            </div>

            <div className="scorecard-card form-full">
              <div className="scorecard-header-bar">
                <h3>Hole-by-Hole Par Setup</h3>
              </div>

              <div className="scorecard-row">
                {newCourseHolePars.slice(0, 9).map((p, idx) => renderNewCourseHoleCard(p, idx))}
                <div className="hole-cell hole-cell-summary">
                  <span>OUT</span>
                  <strong>{newCourseHolePars.slice(0, 9).reduce((a, b) => a + Number(b || 0), 0)}</strong>
                </div>
              </div>

              <div className="scorecard-row">
                {newCourseHolePars.slice(9, 18).map((p, idx) => renderNewCourseHoleCard(p, idx + 9))}
                <div className="hole-cell hole-cell-summary">
                  <span>IN</span>
                  <strong>{newCourseHolePars.slice(9, 18).reduce((a, b) => a + Number(b || 0), 0)}</strong>
                </div>
              </div>

              <div className="scorecard-total-banner total-even-par">
                <div className="total-splits">
                  <span>
                    OUT: <strong>{newCourseHolePars.slice(0, 9).reduce((a, b) => a + Number(b || 0), 0)}</strong>
                  </span>
                  <span>
                    IN: <strong>{newCourseHolePars.slice(9, 18).reduce((a, b) => a + Number(b || 0), 0)}</strong>
                  </span>
                </div>
                <div className="total-main">
                  <span>COURSE PAR</span>
                  <strong>{newCourseHolePars.reduce((a, b) => a + Number(b || 0), 0)}</strong>
                </div>
              </div>
            </div>

            <div className="btn-group form-full">
              <button type="submit" className="btn btn-primary">
                Save Course
              </button>
            </div>
          </form>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="course">
              Golf Course {selectedCourse ? `(Par ${coursePar}, ${selectedCourse.total_fairways} FW)` : ""}
            </label>
            <select id="course" required value={courseId} onChange={(e) => handleCourseChange(e.target.value)}>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Par {c.par})
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ justifyContent: "flex-end" }}>
            <label aria-hidden="true" style={{ visibility: "hidden", display: "none" }}>
              Course Action
            </label>
            <button
              type="button"
              className="btn"
              style={{ width: "100%", padding: "0.6rem 0.75rem" }}
              onClick={() => setShowNewCourse(!showNewCourse)}
            >
              {showNewCourse ? "− Close New Course" : "+ Add New Course"}
            </button>
          </div>

          <div className="field">
            <label htmlFor="date">Date</label>
            <input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="tees">Tees</label>
            <select id="tees" value={tees} onChange={(e) => setTees(e.target.value)}>
              <option value="Championship">Championship</option>
              <option value="White">White</option>
              <option value="Yellow">Yellow</option>
              <option value="Blue">Blue</option>
              <option value="Red">Red</option>
            </select>
          </div>

          {/* Dedicated Scorecard Card */}
          <div className="scorecard-card form-full">
            <div className="scorecard-header-bar">
              <h3>Scorecard</h3>
              <div className="scorecard-legend">
                <span className="legend-item">
                  <i className="legend-dot score-eagle" /> Eagle
                </span>
                <span className="legend-item">
                  <i className="legend-dot score-birdie" /> Birdie
                </span>
                <span className="legend-item">
                  <i className="legend-dot score-par" /> Par
                </span>
                <span className="legend-item">
                  <i className="legend-dot score-bogey" /> Bogey
                </span>
                <span className="legend-item">
                  <i className="legend-dot score-double" /> Double+
                </span>
              </div>
            </div>

            {/* Front 9 + OUT */}
            <div className="scorecard-row">
              {holeScores.slice(0, 9).map((score, idx) => renderHoleCard(score, idx))}
              <div className="hole-cell hole-cell-summary">
                <span>OUT</span>
                <small>Par {outPar}</small>
                <strong>{outScore}</strong>
              </div>
            </div>

            {/* Back 9 + IN */}
            <div className="scorecard-row">
              {holeScores.slice(9, 18).map((score, idx) => renderHoleCard(score, idx + 9))}
              <div className="hole-cell hole-cell-summary">
                <span>IN</span>
                <small>Par {inPar}</small>
                <strong>{inScore}</strong>
              </div>
            </div>

            {/* Full-width Gross Total Banner */}
            <div className={`scorecard-total-banner ${getTotalBarClass()}`}>
              <div className="total-splits">
                <span>OUT: <strong>{outScore}</strong></span>
                <span>IN: <strong>{inScore}</strong></span>
                <span>PAR: <strong>{coursePar}</strong></span>
              </div>
              <div className="total-main">
                <span>GROSS TOTAL</span>
                <strong>
                  {grossTotal} <span>({formattedDiff})</span>
                </strong>
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="fairways_hit">
              Fairways Hit (0–{selectedCourse?.total_fairways ?? 14})
            </label>
            <input
              id="fairways_hit"
              type="number"
              min={0}
              max={selectedCourse?.total_fairways ?? 14}
              value={fairwaysHit}
              required
              onChange={(e) => setFairwaysHit(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="gir">Greens in Regulation (0–18)</label>
            <input
              id="gir"
              type="number"
              min={0}
              max={18}
              value={gir}
              required
              onChange={(e) => setGir(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="total_putts">Total Putts</label>
            <input
              id="total_putts"
              type="number"
              min={0}
              max={90}
              value={totalPutts}
              required
              onChange={(e) => setTotalPutts(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="penalties">Penalty Strokes</label>
            <input
              id="penalties"
              type="number"
              min={0}
              max={30}
              value={penalties}
              required
              onChange={(e) => setPenalties(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ud_made">Up &amp; Downs Saved</label>
            <input
              id="ud_made"
              type="number"
              min={0}
              max={18}
              value={udMade}
              required
              onChange={(e) => setUdMade(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ud_att">Up &amp; Down Attempts</label>
            <input
              id="ud_att"
              type="number"
              min={0}
              max={18}
              value={udAttempts}
              required
              onChange={(e) => setUdAttempts(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ss_made">Sand Saves Made</label>
            <input
              id="ss_made"
              type="number"
              min={0}
              max={18}
              value={ssMade}
              required
              onChange={(e) => setSsMade(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ss_att">Sand Save Attempts</label>
            <input
              id="ss_att"
              type="number"
              min={0}
              max={18}
              value={ssAttempts}
              required
              onChange={(e) => setSsAttempts(e.target.value)}
            />
          </div>

          <div className="field form-full">
            <label htmlFor="notes">Round Notes</label>
            <textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="btn-group form-full">
            <button type="submit" className="btn btn-primary">
              {editingRound ? "Update Round" : "Save Round"}
            </button>
            {editingRound && (
              <button type="button" className="btn" onClick={() => navigate("/")}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}