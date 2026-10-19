const tones = {
  slate: 'bg-slate-100 text-slate-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
};

export default function Badge({ tone = 'slate', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

const difficultyTone = {
  Beginner: 'emerald',
  Intermediate: 'amber',
  Advanced: 'rose',
};

export function DifficultyBadge({ level }) {
  return <Badge tone={difficultyTone[level] ?? 'slate'}>{level}</Badge>;
}
