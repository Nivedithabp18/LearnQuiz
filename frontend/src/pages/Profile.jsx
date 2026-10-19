import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { fetchMyEnrollments } from '../services/enrollmentApi';
import { fetchMyAttempts } from '../services/quizApi';
import { getInitials } from '../utils/format';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Everything on this page comes from MongoDB.
  const { data: enrollments } = useApiData(fetchMyEnrollments);
  const { data: attempts } = useApiData(fetchMyAttempts);

  const passedCourseIds = new Set(
    (attempts ?? []).filter((attempt) => attempt.passed).map((attempt) => attempt.courseId)
  );
  const completed = (enrollments ?? []).filter(
    (enrollment) => enrollment.completed && passedCourseIds.has(enrollment.course.id)
  ).length;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const stats = [
    { label: 'Enrolled courses', value: enrollments ? enrollments.length : '-' },
    { label: 'Completed courses', value: enrollments && attempts ? completed : '-' },
    { label: 'Quiz attempts', value: attempts ? attempts.length : '-' },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Profile</h1>

      <div className="card p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-xl font-semibold text-indigo-700">
            {getInitials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-sm text-slate-600">{user.email}</p>
            <div className="mt-2">
              <Badge tone="indigo">Student</Badge>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs text-slate-500">{stat.label}</dt>
              <dd className="mt-1 text-xl font-semibold text-slate-900">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Account</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
