import './MoodChart.css';

export default function MoodChart({ data }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="mood-chart">
      {data.map((d, i) => (
        <div key={i} className="chart-bar-container">
          <span className="chart-label">{d.label}</span>
          <div className="chart-bar" style={{ height: `${(d.value / max) * 100}%` }} />
          <span className="chart-value">{d.value}</span>
        </div>
      ))}
    </div>
  );
}