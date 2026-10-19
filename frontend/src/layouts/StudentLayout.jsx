import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, History, LayoutDashboard, User } from 'lucide-react';

const items = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/learning', label: 'Learning', icon: BookOpen, end: false },
  { to: '/student/quizzes', label: 'Quiz History', icon: History, end: false },
  { to: '/student/profile', label: 'Profile', icon: User, end: false },
];

const itemClass = ({ isActive }) =>
  `flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-medium transition ${
    isActive
      ? 'border-indigo-600 text-indigo-700'
      : 'border-transparent text-slate-600 hover:text-slate-900'
  }`;

export default function StudentLayout() {
  return (
    <div className="min-h-[70vh] bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <nav aria-label="Student" className="page-container flex gap-2 overflow-x-auto">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={itemClass}>
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="page-container py-8">
        <Outlet />
      </div>
    </div>
  );
}
