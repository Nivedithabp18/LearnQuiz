import { useState } from 'react';
import { CheckCircle2, ChevronDown, Circle } from 'lucide-react';

export default function ChapterSidebar({ chapters, completedIds, activeIndex, onSelect }) {
  const [open, setOpen] = useState(false);
  const doneCount = chapters.filter((chapter) => completedIds.includes(chapter.id)).length;

  return (
    <aside className="card h-fit p-3 lg:sticky lg:top-24">
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left lg:pointer-events-none"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="chapter-list"
      >
        <span className="text-sm font-semibold text-slate-900">
          Chapters ({doneCount}/{chapters.length})
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`text-slate-500 transition lg:hidden ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <ol id="chapter-list" className={`${open ? 'block' : 'hidden'} mt-1 space-y-1 lg:block`}>
        {chapters.map((chapter, index) => {
          const active = index === activeIndex;
          const done = completedIds.includes(chapter.id);
          return (
            <li key={chapter.id}>
              <button
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => {
                  onSelect(index);
                  setOpen(false);
                }}
                className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  active
                    ? 'bg-indigo-50 font-semibold text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {done ? (
                  <CheckCircle2
                    size={18}
                    aria-label="Completed"
                    className="mt-0.5 shrink-0 text-emerald-600"
                  />
                ) : (
                  <Circle size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-300" />
                )}
                <span>{chapter.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
