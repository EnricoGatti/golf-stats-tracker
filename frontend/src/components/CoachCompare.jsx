import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { api } from "../services/api";

const ATHLETE_COLORS = [
  "#1b4332", // Tour Green
  "#1d4ed8", // Cobalt Blue
  "#b45309", // Warm Ochre
  "#6d28d9", // Deep Violet
  "#be123c", // Crimson
  "#0f766e", // Teal
];

const COMPARISON_METRICS = [
  { key: "score_to_par", label: "Score vs Par (Single Round)", unit: "strokes", pad: 1 },
  { key: "cumulative_avg_to_par", label: "Cumulative Avg Score vs Par (μ)", unit: "strokes", pad: 1 },
  { key: "cumulative_std_to_par", label: "Scoring Consistency — Std Dev (σ)", unit: "strokes", pad: 0.5, minClamp: 0 },
  { key: "gir_percentage", label: "Greens in Regulation (%)", unit: "%", pad: 5, minClamp: 0, maxClamp: 100 },
  { key: "fir_percentage", label: "Fairways Hit (%)", unit: "%", pad: 5, minClamp: 0, maxClamp: 100 },
  { key: "total_putts", label: "Total Putts per Round", unit: "putts", pad: 1, minClamp: 18 },
  { key: "scrambling_percentage", label: "Scrambling (%)", unit: "%", pad: 5, minClamp: 0, maxClamp: 100 },
  { key: "penalties", label: "Penalty Strokes", unit: "penalties", pad: 1, minClamp: 0 },
];

function formatDateTick(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" });
}

export default function CoachCompare() {
  const [roster, setRoster] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [activeMetrics, setActiveMetrics] = useState([]);
  const [pendingMetric, setPendingMetric] = useState("");
  const [loadingRoster, setLoadingRoster] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRoster() {
      try {
        const data = await api.getActiveAthletes();
        setRoster(data);
        if (data.length >= 2) {
          setSelectedIds([data[0].player.id, data[1].player.id]);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingRoster(false);
      }
    }
    loadRoster();
  }, []);

  function toggleAthlete(playerId) {
    setSelectedIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  }

  async function handleStartComparison() {
    if (selectedIds.length < 2) {
      setError("Please select at least 2 athletes from your roster.");
      return;
    }
    setError("");
    setLoadingCompare(true);
    try {
      const res = await api.compareAthletes(selectedIds);
      setComparisonData(res.athletes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCompare(false);
    }
  }

  useEffect(() => {
    if (!comparisonData) return;
    if (selectedIds.length < 2) {
      setComparisonData(null);
      return;
    }
    let active = true;
    api
      .compareAthletes(selectedIds)
      .then((res) => {
        if (active) setComparisonData(res.athletes);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [selectedIds]);

  const availableMetrics = useMemo(
    () => COMPARISON_METRICS.filter((m) => !activeMetrics.includes(m.key)),
    [activeMetrics]
  );

  useEffect(() => {
    if (availableMetrics.length > 0 && !availableMetrics.some((m) => m.key === pendingMetric)) {
      setPendingMetric(availableMetrics[0].key);
    }
  }, [availableMetrics, pendingMetric]);

  function handleAddMetric() {
    if (!pendingMetric || activeMetrics.includes(pendingMetric)) return;
    setActiveMetrics((prev) => [...prev, pendingMetric]);
  }

  function handleRemoveMetric(metricKey) {
    setActiveMetrics((prev) => prev.filter((k) => k !== metricKey));
  }

  // Build chronological timeline merged across all dates played by selected athletes
  const buildTimelineForMetric = (metricMeta) => {
    if (!comparisonData || comparisonData.length === 0) {
      return { rows: [], yDomain: ["auto", "auto"] };
    }

    const metricKey = metricMeta.key;
    const rowsByDate = new Map();
    const allValues = [];

    comparisonData.forEach((athlete) => {
     const runningScores = [];

     athlete.rounds_series.forEach((entry) => {
       let val = entry[metricKey];

       if (
         metricKey === "cumulative_avg_to_par" ||
         metricKey === "cumulative_std_to_par"
       ) {
         const rawScore = entry.score_to_par;
         if (rawScore !== null && rawScore !== undefined && !Number.isNaN(rawScore)) {
           runningScores.push(rawScore);
           const n = runningScores.length;
           const mean = runningScores.reduce((acc, x) => acc + x, 0) / n;

           if (metricKey === "cumulative_avg_to_par") {
             val = Number(mean.toFixed(2));
           } else {
             // Standard deviation requires at least 2 rounds to be meaningful
             if (n < 2) {
               val = null;
             } else {
               const variance =
                 runningScores.reduce((acc, x) => acc + (x - mean) ** 2, 0) / n;
               val = Number(Math.sqrt(variance).toFixed(2));
             }
           }
         }
       }

       if (val === null || val === undefined || Number.isNaN(val)) return;

       allValues.push(val);
       const dateStr = entry.date;
       if (!rowsByDate.has(dateStr)) {
         rowsByDate.set(dateStr, {
           date: dateStr,
           timestamp: new Date(`${dateStr}T12:00:00`).getTime(),
         });
       }
       const row = rowsByDate.get(dateStr);
       row[`player_${athlete.id}`] = val;
       row[`course_${athlete.id}`] = entry.course_name;
     });
   });

    const rows = Array.from(rowsByDate.values()).sort((a, b) => a.timestamp - b.timestamp);

    if (allValues.length === 0) {
      return { rows, yDomain: ["auto", "auto"] };
    }

    const rawMin = Math.min(...allValues);
    const rawMax = Math.max(...allValues);
    const span = Math.max(rawMax - rawMin, metricMeta.pad * 2);
    const margin = Math.max(metricMeta.pad, Math.ceil(span * 0.15));

    let yMin = Math.floor(rawMin - margin);
    let yMax = Math.ceil(rawMax + margin);

    if (metricMeta.minClamp !== undefined) {
      yMin = Math.max(metricMeta.minClamp, yMin);
    }
    if (metricMeta.maxClamp !== undefined) {
      yMax = Math.min(metricMeta.maxClamp, yMax);
    }

    return { rows, yDomain: [yMin, yMax] };
  };

  if (loadingRoster) {
    return (
      <section className="panel">
        <p>Loading roster...</p>
      </section>
    );
  }

  return (
    <>
      <div className=" panel panel-bannered">
        <div className="panel-banner-header">
          <h2 style={{ margin: 0 }}>Multi-Athlete Comparison</h2>
        </div>
        <div className="panel-banner-body">
          <section>
            {error && <p className="error-msg">{error}</p>}

            {roster.length < 2 ? (
              <>
                <p className="empty-state">
                  You need at least 2 active athletes in your roster to compare trends.
                </p>
                <div className="btn-group" style={{ marginTop: "1rem" }}>
                  <Link to="/" className="btn">
                    &larr; Back to Roster
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="muted-text" style={{ marginTop: 0 }}>
                  1. Select two or more athletes from your roster:
                </p>
                <div className="athlete-selector-bar">
                  {roster.map(({ player }, idx) => {
                    const isSelected = selectedIds.includes(player.id);
                    const color = ATHLETE_COLORS[idx % ATHLETE_COLORS.length];
                    return (
                      <button
                        key={player.id}
                        type="button"
                        className={`athlete-chip ${isSelected ? "selected" : ""}`}
                        style={
                          isSelected
                            ? { borderColor: color, backgroundColor: `${color}15`, color }
                            : undefined
                        }
                        onClick={() => toggleAthlete(player.id)}
                      >
                        <span
                          className="color-dot"
                          style={{ backgroundColor: isSelected ? color : "#b8b2a6" }}
                        />
                        @{player.username}
                      </button>
                    );
                  })}
                </div>

                <div className="btn-group" style={{ marginTop: "1rem" }}>
                  {!comparisonData && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={selectedIds.length < 2 || loadingCompare}
                      onClick={handleStartComparison}
                    >
                      {loadingCompare ? "Loading data..." : "Create Comparison"}
                    </button>
                  )}
                  <Link to="/" className="btn">
                    &larr; Back to Roster
                  </Link>
                </div>
              </>
            )}
          </section>

          {comparisonData && (
            <section>
              <h2>Comparison Charts</h2>
              <div className="charts-grid">
                {activeMetrics.map((metricKey) => {
                  const meta = COMPARISON_METRICS.find((m) => m.key === metricKey);
                  const { rows: chartData, yDomain } = buildTimelineForMetric(meta);
                  return (
                    <div key={metricKey} className="chart-box compare-chart-card">
                      <div className="compare-chart-head">
                        <h3 style={{ margin: 0 }}>{meta?.label || metricKey}</h3>
                        <button
                          type="button"
                          className="btn btn-icon-close"
                          title="Remove chart"
                          aria-label={`Remove ${meta?.label} chart`}
                          onClick={() => handleRemoveMetric(metricKey)}
                        >
                          &times;
                        </button>
                      </div>

                      {chartData.length === 0 ? (
                        <p className="muted-text">No round data available for selected athletes.</p>
                      ) : (
                        <ResponsiveContainer width="100%" height={260}>
                          <LineChart
                            data={chartData}
                            margin={{ top: 10, right: 18, left: -10, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2dcd0" />
                            <XAxis
                              type="number"
                              dataKey="timestamp"
                              domain={["dataMin", "dataMax"]}
                              scale="time"
                              tickFormatter={formatDateTick}
                              tick={{ fontSize: 11 }}
                              minTickGap={24}
                            />
                            <YAxis domain={yDomain} tick={{ fontSize: 12 }} />
                            <Tooltip
                              labelFormatter={(ts) => formatDateTick(ts)}
                              formatter={(value, name, item) => {
                                const athleteId = item.dataKey.replace("player_", "");
                                const course = item.payload?.[`course_${athleteId}`];
                                return [
                                  `${value} ${meta?.unit || ""}${course ? ` (${course})` : ""}`,
                                  name,
                                ];
                              }}
                            />
                            <Legend />
                            {comparisonData.map((athlete) => {
                              const rosterIndex = roster.findIndex(
                                (r) => r.player.id === athlete.id
                              );
                              const color =
                                ATHLETE_COLORS[
                                  (rosterIndex >= 0 ? rosterIndex : 0) % ATHLETE_COLORS.length
                                ];
                              return (
                                <Line
                                  key={athlete.id}
                                  type="monotone"
                                  dataKey={`player_${athlete.id}`}
                                  name={`@${athlete.username}`}
                                  stroke={color}
                                  strokeWidth={2.5}
                                  dot={{ r: 4, fill: color }}
                                  connectNulls
                                />
                              );
                            })}
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  );
                })}

                {/* Dashed Add-Metric Placeholder Frame */}
                {availableMetrics.length > 0 && (
                  <div className="add-metric-slot">
                    <strong>+ Add Comparison Statistic</strong>
                    <p
                      className="muted-text"
                      style={{ margin: "0.25rem 0 0.75rem", fontSize: "0.85rem" }}
                    >
                      Choose a metric to plot across selected athletes over time.
                    </p>
                    <div className="add-metric-controls">
                      <select
                        aria-label="Select comparison statistic"
                        value={pendingMetric}
                        onChange={(e) => setPendingMetric(e.target.value)}
                      >
                        {availableMetrics.map((m) => (
                          <option key={m.key} value={m.key}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-primary" onClick={handleAddMetric}>
                        Add Chart
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}