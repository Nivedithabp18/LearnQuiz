import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import RoleToggle from '../components/RoleToggle';
import { useAuth } from '../context/AuthContext';
import { canVisit, homePathFor } from '../utils/roles';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();

  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    setSubmitting(true);
    const result = await login({ email, password, role });
    setSubmitting(false);
    if (!result.ok) setError(result.error);
    // On success the user state changes and the redirect below takes over.
  };

  if (user) {
    // Go back to where they were headed if their role may open it, otherwise to their own dashboard.
    const from = location.state?.from;
    const target = from && canVisit(from, user.role) ? from : homePathFor(user.role);
    return <Navigate to={target} replace />;
  }

  return (
    <AuthCard title="Log in" subtitle="Welcome back. Pick up where you left off.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <span className="field-label" id="role-label">
            I am a
          </span>
          <RoleToggle
            value={role}
            onChange={(value) => {
              setRole(value);
              setError('');
            }}
          />
        </div>

        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to LearnQuiz?{' '}
        <Link to="/register" className="font-semibold text-indigo-700 hover:text-indigo-800">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
