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

  function handleNewCourseParChange(index, value) {
    const updated = [...newCourseHolePars];
    updated[index] = value === "" ? 4 : Number(value);
    setNewCourseHolePars(updated);
    setNewCourseFairways(updated.filter((p) => p >= 4).length);
  }

  const outScore = holeScores.slice(0, 9).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const inScore = holeScores.slice(9, 18).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const grossTotal = outScore + inScore;
  const coursePar = activeHolePars.reduce((acc, v) => acc + v, 0);
  const diffToPar = grossTotal - coursePar;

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

  return (
    <section className="panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <h2>{editingRound ? "Edit Round" : "Log New Round"}</h2>
        <button type="button" className="btn" onClick={() => setShowNewCourse(!showNewCourse)}>
          {showNewCourse ? "Close Course Form" : "+ Add New Course"}
        </button>
      </div>

      {error && <p className="error-msg">{error}</p>}

      {showNewCourse && (
        <form onSubmit={handleAddCourse} className="form-grid" style={{ marginBottom: "1rem", padding: "0.75rem", border: "1px dashed #999" }}>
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
            <label htmlFor="new-course-fw">
              Total Fairways (Course Par: {newCourseHolePars.reduce((a, b) => a + Number(b || 0), 0)})
            </label>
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

          <div className="scorecard-block form-full">
            <strong>Hole-by-Hole Par Setup</strong>
            <div className="scorecard-row">
              {newCourseHolePars.slice(0, 9).map((p, idx) => (
                <div key={idx} className="hole-cell">
                  <label htmlFor={`nc-par-${idx + 1}`}>H{idx + 1}</label>
                  <input
                    id={`nc-par-${idx + 1}`}
                    type="number"
                    min={3}
                    max={6}
                    value={p}
                    onChange={(e) => handleNewCourseParChange(idx, e.target.value)}
                  />
                </div>
              ))}
              <div className="hole-cell hole-cell-summary">
                <span>OUT</span>
                <span>{newCourseHolePars.slice(0, 9).reduce((a, b) => a + Number(b || 0), 0)}</span>
              </div>
            </div>
            <div className="scorecard-row">
              {newCourseHolePars.slice(9, 18).map((p, idx) => (
                <div key={idx + 9} className="hole-cell">
                  <label htmlFor={`nc-par-${idx + 10}`}>H{idx + 10}</label>
                  <input
                    id={`nc-par-${idx + 10}`}
                    type="number"
                    min={3}
                    max={6}
                    value={p}
                    onChange={(e) => handleNewCourseParChange(idx + 9, e.target.value)}
                  />
                </div>
              ))}
              <div className="hole-cell hole-cell-summary">
                <span>IN</span>
                <span>{newCourseHolePars.slice(9, 18).reduce((a, b) => a + Number(b || 0), 0)}</span>
              </div>
            </div>
          </div>

          <div className="btn-group form-full">
            <button type="submit" className="btn btn-primary">Save Course</button>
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

        <div className="field">
          <label>Computed Gross Score</label>
          <input
            type="text"
            readOnly
            value={`${grossTotal} (${diffToPar === 0 ? "E" : diffToPar > 0 ? `+${diffToPar}` : diffToPar})`}
          />
        </div>

        {/* 18-Hole Scorecard */}
        <div className="scorecard-block form-full">
          <strong>Hole-by-Hole Scorecard (Defaulted to Hole Par)</strong>

          <div className="scorecard-row">
            {holeScores.slice(0, 9).map((score, idx) => (
              <div key={idx} className="hole-cell">
                <label htmlFor={`hole-${idx + 1}`}>H{idx + 1}</label>
                <small>Par {activeHolePars[idx]}</small>
                <input
                  id={`hole-${idx + 1}`}
                  type="number"
                  min={1}
                  max={15}
                  required
                  value={score}
                  onChange={(e) => handleHoleScoreChange(idx, e.target.value)}
                />
              </div>
            ))}
            <div className="hole-cell hole-cell-summary">
              <span>OUT</span>
              <small>Par {activeHolePars.slice(0, 9).reduce((a, b) => a + b, 0)}</small>
              <span>{outScore}</span>
            </div>
          </div>

          <div className="scorecard-row">
            {holeScores.slice(9, 18).map((score, idx) => (
              <div key={idx + 9} className="hole-cell">
                <label htmlFor={`hole-${idx + 10}`}>H{idx + 10}</label>
                <small>Par {activeHolePars[idx + 9]}</small>
                <input
                  id={`hole-${idx + 10}`}
                  type="number"
                  min={1}
                  max={15}
                  required
                  value={score}
                  onChange={(e) => handleHoleScoreChange(idx + 9, e.target.value)}
                />
              </div>
            ))}
            <div className="hole-cell hole-cell-summary">
              <span>IN</span>
              <small>Par {activeHolePars.slice(9, 18).reduce((a, b) => a + b, 0)}</small>
              <span>{inScore}</span>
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
    </section>
  );
}