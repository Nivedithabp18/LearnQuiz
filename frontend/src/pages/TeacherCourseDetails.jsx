import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Layers, Pencil, Users } from 'lucide-react';
import Badge, { DifficultyBadge } from '../components/Badge';
import CourseStatusAction from '../components/CourseStatusAction';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import useApiData from '../hooks/useApiData';
import { fetchTeacherCourse } from '../services/teacherApi';
import { formatDate } from '../utils/format';

// A teacher's read-only view of one of their own courses (drafts included).
export default function TeacherCourseDetails() {
  const { courseId } = useParams();
  const location = useLocation();
  const { data, loading, error, status, reload } = useApiData(
    () => fetchTeacherCourse(courseId),
    [courseId]
  );
  const [newStatus, setNewStatus] = useState(null); // set after publish / unpublish on this page
  const [notice, setNotice] = useState(location.state?.message ?? '');

  if (loading) return <LoadingState label="Loading course..." />;

  if (status === 404 || status === 400) {
    return (
      <EmptyState
        title="Course not found"
        message="This course does not exist, or it does not belong to your account."
        action={
          <Link to="/teacher/courses" className="btn-primary">
            Manage Courses
          </Link>
        }
      />
    );
  }

  if (error) return <ErrorState title="Could not load this course" message={error} onRetry={reload} />;

  const course = newStatus ? { ...data, status: newStatus } : data;
  const published = course.status === 'published';

  return (
    <div className="space-y-6">
      <Link
        to="/teacher/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Manage courses
      </Link>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge tone="slate">{course.category}</Badge>
              <DifficultyBadge level={course.difficulty} />
              <Badge tone={published ? 'emerald' : 'amber'}>{published ? 'Published' : 'Draft'}</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{course.title}</h1>
            <p className="mt-1 text-sm text-slate-500">Instructor: {course.instructor}</p>
          </div>

          <div className="flex flex-wrap items-start gap-2">
            <Link to={`/teacher/courses/${course.id}/edit`} className="btn-secondary btn-sm">
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Link>
            <CourseStatusAction
              course={course}
              onChanged={(updated) => {
                setNewStatus(updated.status);
                setNotice(
                  updated.status === 'published'
                    ? 'This course is now published.'
                    : 'This course was moved to drafts.'
                );
              }}
            />
          </div>
        </div>

        <p className="mt-5 whitespace-pre-line leading-7 text-slate-700">{course.description}</p>

        <dl className="mt-6 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Chapters</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">{course.chapterCount}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Enrollments</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">{course.enrollmentCount}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Created</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{formatDate(course.createdAt)}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Link name</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-slate-900">{course.slug}</dd>
          </div>
        </dl>

        {published ? (
          <Link
            to={`/courses/${course.slug}`}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800"
          >
            <ExternalLink size={16} aria-hidden="true" />
            View as a student sees it
          </Link>
        ) : (
          <p className="mt-5 text-sm text-slate-500">
            This course is a draft, so students cannot see it yet.
          </p>
        )}
      </div>

      <section aria-labelledby="chapters-heading">
        <h2 id="chapters-heading" className="text-lg font-semibold text-slate-900">
          Chapters
        </h2>
        {course.chapters.length === 0 ? (
          <div className="card mt-4 flex items-center gap-3 p-5 text-sm text-slate-600">
            <Layers size={18} aria-hidden="true" className="shrink-0 text-slate-400" />
            This course has no chapters yet. Chapter editing is coming in a later stage.
          </div>
        ) : (
          <ol className="card mt-4 divide-y divide-slate-100">
            {course.chapters.map((chapter, index) => (
              <li key={chapter.id} className="flex items-start gap-4 p-5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-medium text-slate-900">{chapter.title}</h3>
                  {chapter.summary && <p className="mt-0.5 text-sm text-slate-600">{chapter.summary}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
