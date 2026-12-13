import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <section className="page-section" style={{textAlign:'center'}}>
      <h1 style={{fontSize:'6rem', background:'linear-gradient(135deg, var(--primary), var(--accent))', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent'}}>404</h1>
      <p>Page not found</p>
      <Link to="/" className="btn btn-primary">Go Home</Link>
    </section>
  );
}