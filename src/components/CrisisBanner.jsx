export default function CrisisBanner({ message }) {
  return (
    <div className="crisis-banner">
      <span style={{ fontSize: '1.5rem' }}>⚠️</span>
      <p>{message || "If you're in crisis, help is available. You are not alone."}</p>
      <span style={{ fontSize: '1.5rem' }}>📞 988 (Suicide & Crisis Lifeline)</span>
    </div>
  );
}