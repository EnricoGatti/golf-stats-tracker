import {
  ResponsiveContainer,
  LineChart,
  Line,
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

  const chartData = trend.map((item) => ({
    ...item,
    shortDate: item.date.slice(5), // MM-DD per compattezza su mobile
  }));

  return (
    <section className="panel" aria-label="Performance Trends">
      <h2>Performance Trends (Last {chartData.length} Rounds)</h2>
      <div className="charts-grid">
        <article className="chart-box">
          <h3>Score vs Par</h3>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="shortDate" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip
                  formatter={(value) => [value === 0 ? "E" : value > 0 ? `+${value}` : value, "To Par"]}
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload ? `${payload[0].payload.date} — ${payload[0].payload.course_name}` : label
                  }
                />
                <ReferenceLine y={0} stroke="#666" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="score_to_par"
                  name="Score vs Par"
                  stroke="#1a1a1a"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-box">
          <h3>GIR & Putts per Round</h3>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="shortDate" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload ? `${payload[0].payload.date} — ${payload[0].payload.course_name}` : label
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="gir" name="GIR (0-18)" fill="#2e7d32" radius={[3, 3, 0, 0]} />
                <Bar dataKey="putts" name="Total Putts" fill="#455a64" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
    </section>
  );
}