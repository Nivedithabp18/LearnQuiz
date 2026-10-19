import { GraduationCap, Presentation } from 'lucide-react';

const roles = [
  { value: 'student', label: 'Student', icon: GraduationCap },
  { value: 'teacher', label: 'Teacher', icon: Presentation },
];

export default function RoleToggle({ value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label="Log in as"
      className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
    >
      {roles.map(({ value: roleValue, label, icon: Icon }) => {
        const active = value === roleValue;
        return (
          <button
            key={roleValue}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(roleValue)}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              active
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
