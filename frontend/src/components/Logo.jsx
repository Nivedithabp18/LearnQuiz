import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function Logo({ showTagline = true, to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="LearnQuiz home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
        <GraduationCap size={20} aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-bold tracking-tight text-slate-900">LearnQuiz</span>
        {showTagline && (
          <span className="hidden text-xs text-slate-500 sm:block">Learn. Practice. Improve.</span>
        )}
      </span>
    </Link>
  );
}
