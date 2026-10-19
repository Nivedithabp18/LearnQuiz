import { BookOpen } from 'lucide-react';

export default function EmptyState({ icon: Icon = BookOpen, title, message, action }) {
  return (
    <div className="card mx-auto my-8 max-w-lg p-8 text-center sm:p-10">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <Icon size={24} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-xl font-semibold text-slate-900">{title}</h2>
      {message && <p className="mt-2 text-slate-600">{message}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
