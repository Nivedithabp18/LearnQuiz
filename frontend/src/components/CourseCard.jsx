import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import Badge, { DifficultyBadge } from './Badge';
import CourseIcon from './CourseIcon';
import ProgressBar from './ProgressBar';

export default function CourseCard({ course, enrollment = null }) {
  return (
    <article className="card flex h-full flex-col p-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <CourseIcon category={course.category} />
      </span>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="slate">{course.category}</Badge>
        <DifficultyBadge level={course.difficulty} />
      </div>

      <h3 className="mt-3 text-lg font-semibold text-slate-900">{course.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{course.description}</p>

      <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-500">
        <Layers size={16} aria-hidden="true" />
        {course.chapters.length} chapters
      </p>

      {enrollment && (
        <div className="mt-4">
          <ProgressBar value={enrollment.progress} label={`${course.title} progress`} />
          <p className="mt-1.5 text-xs text-slate-500">
            {enrollment.completedCount} of {enrollment.totalChapters} chapters complete
          </p>
        </div>
      )}

      <div className="mt-auto pt-5">
        <Link to={`/courses/${course.id}`} className="btn-secondary w-full">
          View Course
        </Link>
      </div>
    </article>
  );
}
