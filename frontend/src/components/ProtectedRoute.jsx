import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { accessDecision } from '../utils/roles';

// Shows the page only to a signed-in user with the required role.
// Not signed in -> login page. Wrong role -> that user's own dashboard.
export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  const location = useLocation();
  const decision = accessDecision(user, role);

  if (decision.type === 'login') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (decision.type === 'redirect') {
    return <Navigate to={decision.to} replace />;
  }

  return children;
}
