import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, BookOpen, Layers, Pencil, Plus, Users } from 'lucide-react';
import Badge, { DifficultyBadge } from '../components/Badge';
import CourseIcon from '../components/CourseIcon';
import CourseStatusAction from '../components/CourseStatusAction';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import useApiData from '../hooks/useApiData';
import { fetchTeacherCourses } from '../services/teacherApi';

// The teacher's own courses with everything needed to manage them.
export default function TeacherCourses() {
  const location = useLocation();
  const { data, loading, error, reload } = useApiData(fetchTeacherCourses);
  const [statusById, setStatusById] = useState({}); // statuses changed on this page
  const [notice, setNotice] = useState(location.state?.message ?? '');

  const courses = (data ?? []).map((course) =>
    statusById[course.id] ? { ...course, status: statusById[course.id] } : course
  );

  const handleChanged = (updated) => {
    setStatusById((previous) => ({ ...previous, [updated.id]: updated.status }));
    setNotice(
      updated.status === 'published'
        ? `"${updated.title}" is now published.`
        : `"${updated.title}" was moved to drafts.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/teacher"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Dashboard
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Manage Courses</h1>
            <p className="mt-1 text-slate-600">Create, edit, publish and unpublish your courses.</p>
          </div>
          <Link to="/teacher/courses/new" className="btn-primary">
            <Plus size={18} aria-hidden="true" />
            Create Course
          </Link>
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {loading ? (
        <LoadingState label="Loading your courses..." />
      ) : error ? (
        <ErrorState title="Could not load your courses" message={error} onRetry={reload} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          message="Create your first course to get started. New courses begin as drafts that only you can see."
          action={
            <Link to="/teacher/courses/new" className="btn-primary">
              <Plus size={18} aria-hidden="true" />
              Create Course
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {courses.map((course) => (
            <li key={course.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <CourseIcon category={course.category} />
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/teacher/courses/${course.id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-700"
                    >
                      {course.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone="slate">{course.category}</Badge>
                      <DifficultyBadge level={course.difficulty} />
                      <Badge tone={course.status === 'draft' ? 'amber' : 'emerald'}>
                        {course.status === 'draft' ? 'Draft' : 'Published'}
                      </Badge>
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Layers size={14} aria-hidden="true" />
                        {course.chapterCount} {course.chapterCount === 1 ? 'chapter' : 'chapters'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={14} aria-hidden="true" />
                        {course.enrollmentCount}{' '}
                        {course.enrollmentCount === 1 ? 'enrollment' : 'enrollments'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-start gap-2">
                  <Link to={`/teacher/courses/${course.id}`} className="btn-secondary btn-sm">
                    View
                  </Link>
                  <Link to={`/teacher/courses/${course.id}/edit`} className="btn-secondary btn-sm">
                    <Pencil size={16} aria-hidden="true" />
                    Edit
                  </Link>
                  <CourseStatusAction course={course} onChanged={handleChanged} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
