import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { api } from "../services/api";
import StatsDashboard from "./StatsDashboard";
import PerformanceCharts from "./PerformanceCharts";
import RoundList from "./RoundList";

export default function AthleteDetail() {
  const { athleteId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getAthleteDashboard(athleteId);
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [athleteId]);

  if (loading) {
    return (
      <section className="panel">
        <p>Loading athlete dashboard...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="panel">
        <p className="error-msg">{error}</p>
        <Link to="/" className="btn">
          &larr; Back to Roster
        </Link>
      </section>
    );
  }

  return (
    <>
      <section
        className="panel"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div>
          <h2 style={{ marginBottom: "0.2rem" }}>Athlete: @{data.athlete.username}</h2>
          <span className="muted-text">
            {data.athlete.home_club ? `Club: ${data.athlete.home_club}` : "No home club specified"}
          </span>
        </div>
        <div className="btn-group">
          <Link to="/coach/compare" className="btn">
            Compare Athletes
          </Link>
          <Link to="/" className="btn btn-primary">
            &larr; Back to Roster
          </Link>
        </div>
      </section>

      <StatsDashboard stats={data.stats} />
      <PerformanceCharts trend={data.stats?.trend} />
      <RoundList rounds={data.rounds} readOnly />
    </>
  );
}