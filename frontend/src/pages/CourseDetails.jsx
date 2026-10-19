import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Layers, ListChecks, Target, Timer } from 'lucide-react';
import Badge, { DifficultyBadge } from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { fetchCourseById } from '../services/courseApi';
import { checkEnrollment, enrollInCourse } from '../services/enrollmentApi';
import { getInitials } from '../utils/format';

export default function CourseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: course, loading, error, status, reload } = useApiData(
    () => fetchCourseById(id),
    [id]
  );

  // Is the logged-in student already enrolled? (Logged-out visitors are never enrolled.)
  const { data: enrollmentStatus, loading: checkingEnrollment } = useApiData(
    () => (user?.role === 'student' ? checkEnrollment(id) : Promise.resolve({ enrolled: false })),
    [id, user?.id]
  );
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState('');
  const [justEnrolled, setJustEnrolled] = useState(false);

  if (loading) {
    return (
      <div className="page-container py-12">
        <LoadingState label="Loading course..." />
      </div>
    );
  }

  if (error && status !== 404) {
    return (
      <div className="page-container py-12">
        <ErrorState title="Could not load this course" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="page-container py-12">
        <EmptyState
          title="Course not found"
          message="This course does not exist or may have been removed."
          action={
            <Link to="/courses" className="btn-primary">
              Browse Courses
            </Link>
          }
        />
      </div>
    );
  }

  const quiz = course.quiz; // question count, time limit, pass mark (no questions or answers)
  const enrolled = justEnrolled || Boolean(enrollmentStatus?.enrolled);
  // Real progress comes with the enrollment check. Right after enrolling it is 0 of N.
  const savedEnrollment = enrollmentStatus?.enrollment;
  const progress = enrolled
    ? {
        completed: savedEnrollment?.completedCount ?? 0,
        total: savedEnrollment?.totalChapters ?? course.chapters.length,
        percent: savedEnrollment?.progress ?? 0,
      }
    : null;

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/courses/${course.id}` } });
      return;
    }

    setEnrolling(true);
    setEnrollError('');
    try {
      await enrollInCourse(course.id);
      setJustEnrolled(true);
    } catch (error) {
      // 409 means the student was already enrolled, so just show the enrolled state.
      if (error.status === 409) {
        setJustEnrolled(true);
      } else {
        setEnrollError(error.message);
      }
    } finally {
      setEnrolling(false);
    }
  };

  const facts = [
    { icon: Layers, label: 'Chapters', value: course.chapters.length },
    { icon: ListChecks, label: 'Quiz', value: quiz ? `${quiz.questionCount} questions` : 'None' },
    {
      icon: Timer,
      label: 'Time limit',
      value: quiz ? `${quiz.durationMinutes} min` : '-',
    },
    { icon: Target, label: 'Pass mark', value: quiz ? `${quiz.passMark}%` : '-' },
  ];

  return (
    <div className="page-container py-10">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        All courses
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-10 lg:col-span-2">
          <header>
            <div className="flex flex-wrap gap-2">
              <Badge tone="slate">{course.category}</Badge>
              <DifficultyBadge level={course.difficulty} />
            </div>
            <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">{course.title}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">{course.description}</p>

            <div className="mt-6 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                {getInitials(course.instructor.replace(/^(Dr\.|Prof\.)\s*/, ''))}
              </span>
              <div>
                <p className="text-xs text-slate-500">Instructor</p>
                <p className="font-medium text-slate-900">{course.instructor}</p>
              </div>
            </div>
          </header>

          <section aria-labelledby="chapters-heading">
            <h2 id="chapters-heading" className="text-xl font-semibold text-slate-900">
              Chapters
            </h2>
            <ol className="card mt-4 divide-y divide-slate-100">
              {course.chapters.map((chapter, index) => (
                <li key={chapter.id} className="flex items-start gap-4 p-5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-medium text-slate-900">{chapter.title}</h3>
                    <p className="mt-0.5 text-sm text-slate-600">{chapter.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-1">
          <div className="card p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-slate-900">
              {enrolled ? 'You are enrolled' : 'Ready to start?'}
            </h2>

            {progress && (
              <div className="mt-4">
                <ProgressBar value={progress.percent} label="Course progress" />
                <p className="mt-2 text-sm text-slate-500">
                  {progress.completed} of {progress.total} chapters complete
                </p>
              </div>
            )}

            <dl className="mt-5 space-y-3 text-sm">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="font-medium text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>

            {user?.role === 'teacher' ? (
              <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">
                Teacher accounts cannot enroll in courses.
              </p>
            ) : enrolled ? (
              <Link to={`/student/learning?course=${course.id}`} className="btn-primary mt-6 w-full">
                {progress && progress.completed > 0 ? 'Continue Learning' : 'Start Learning'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleEnroll}
                disabled={enrolling || Boolean(user && checkingEnrollment)}
                className="btn-primary mt-6 w-full"
              >
                {enrolling ? 'Enrolling...' : 'Enroll Now'}
              </button>
            )}

            {justEnrolled && (
              <p role="status" className="mt-3 text-center text-sm text-emerald-700">
                You are enrolled. Start learning whenever you are ready.
              </p>
            )}

            {enrollError && (
              <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {enrollError}
              </p>
            )}

            {!user && (
              <p className="mt-3 text-center text-xs text-slate-500">
                You will be asked to log in first.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
