import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";

export default function PerformanceCharts({ trend }) {
  if (!trend || trend.length === 0) {
    return null;
  }

  const formatToPar = (val) => {
    if (val === null || val === undefined) return "—";
    const num = Number(val);
    if (num === 0) return "E";
    return num > 0 ? `+${num}` : `${num}`;
  };

  // Compute cumulative mean and ±1 SD band starting from the 3rd round (index >= 2)
  const chartData = trend.map((item, idx) => {
    const shortDate = item.date.slice(5); // MM-DD for mobile compactness

    const slice = trend.slice(0, idx + 1).map((d) => d.score_to_par);
    const mean = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    const variance =
      slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / slice.length;
    const sd = Math.sqrt(variance);

    const roundedMean = Number(mean.toFixed(1));
    const lower = Number((mean - sd).toFixed(1));
    const upper = Number((mean + sd).toFixed(1));

    return {
      ...item,
      shortDate,
      cumMean: roundedMean,
      sdRange: [lower, upper],
    };
  });

  return (
    <section className="panel panel-bannered" aria-label="Performance Trends">
      <div className="panel-banner-header">
        <h2>Performance Trends</h2>
      </div>
      <div className="charts-grid panel-banner-body">
        <article className="chart-box">
          <h3>Score vs Par</h3>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <ComposedChart
                data={chartData}
                margin={{ top: 10, right: 16, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2dcd0" />
                <XAxis dataKey="shortDate" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip
                  position={{ y: -14 }}
                  allowEscapeViewBox={{ x: false, y: true }}
                  wrapperStyle={{ zIndex: 10, pointerEvents: "none" }}
                  contentStyle={{
                    backgroundColor: "rgba(255, 253, 249, 0.96)",
                    border: "1px solid #c9c1b2",
                    borderRadius: "8px",
                    padding: "6px 10px",
                    fontSize: "12px",
                    boxShadow: "0 4px 10px rgba(0, 0, 0, 0.08)",
                  }}
                  formatter={(value, name) => {
                    if (name === "±1 SD Band" && Array.isArray(value)) {
                      return [`${formatToPar(value[0])} to ${formatToPar(value[1])}`, name];
                    }
                    return [formatToPar(value), name];
                  }}
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.date} — ${payload[0].payload.course_name}`
                      : label
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <ReferenceLine y={0} stroke="#8c867a" strokeDasharray="3 3" />

                {/* Consistency band (Mean ± 1 SD, visible from round 3) */}
                <Area
                  type="monotone"
                  dataKey="sdRange"
                  name="±1 SD Band"
                  fill="#2d6a4f"
                  fillOpacity={0.14}
                  stroke="none"
                  connectNulls={false}
                />

                {/* Cumulative Mean line (thin dashed, visible from round 3) */}
                <Line
                  type="monotone"
                  dataKey="cumMean"
                  name="Cumulative Avg"
                  stroke="#52796f"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 4 }}
                  connectNulls={false}
                />

                {/* Primary Round Score vs Par line */}
                <Line
                  type="monotone"
                  dataKey="score_to_par"
                  name="Round Score"
                  stroke="#1b4332"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#1b4332" }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-box">
          <h3>GIR &amp; Putts per Round</h3>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 16, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2dcd0" />
                <XAxis dataKey="shortDate" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip
                  position={{ y: -14 }}
                  allowEscapeViewBox={{ x: false, y: true }}
                  wrapperStyle={{ zIndex: 10, pointerEvents: "none" }}
                  contentStyle={{
                    backgroundColor: "rgba(255, 253, 249, 0.96)",
                    border: "1px solid #c9c1b2",
                    borderRadius: "8px",
                    padding: "6px 10px",
                    fontSize: "12px",
                    boxShadow: "0 4px 10px rgba(0, 0, 0, 0.08)",
                  }}
                  formatter={(value, name) => {
                    if (name === "±1 SD Band" && Array.isArray(value)) {
                      return [`${formatToPar(value[0])} to ${formatToPar(value[1])}`, name];
                    }
                    return [formatToPar(value), name];
                  }}
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.date} — ${payload[0].payload.course_name}`
                      : label
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="gir" name="GIR (0-18)" fill="#2d6a4f" radius={[3, 3, 0, 0]} />
                <Bar dataKey="putts" name="Total Putts" fill="#52635b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
    </section>
  );
}