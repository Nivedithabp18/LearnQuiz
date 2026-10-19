export default function ProgressBar({ value, label = 'Progress', className = '' }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
