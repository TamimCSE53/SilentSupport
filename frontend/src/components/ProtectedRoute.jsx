import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <section className="page-section">
        <p style={{ color: 'var(--text-secondary)' }}>Verifying secure session...</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to={adminOnly ? '/admin/login' : '/login'} replace />;
  }

  if (adminOnly) {
    const hasTab2fa = sessionStorage.getItem('ss_admin_2fa_ok') === '1';
    if (user.role !== 'admin' || !user.admin2faVerified || !hasTab2fa) {
      return <Navigate to="/admin/login" replace />;
    }
  }

  return children;
}
