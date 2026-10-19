import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck } from 'lucide-react';
import ChapterSidebar from '../components/ChapterSidebar';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import ProgressBar from '../components/ProgressBar';
import useApiData from '../hooks/useApiData';
import { fetchMyEnrollments } from '../services/enrollmentApi';
import { completeChapter, fetchLearningCourse } from '../services/learningApi';

function CourseLearning({ course, initialProgress }) {
  const { chapters } = course;
  const quiz = course.quiz;

  const [completedIds, setCompletedIds] = useState(initialProgress.completedChapterIds);
  const [index, setIndex] = useState(() => {
    const firstOpen = chapters.findIndex(
      (chapter) => !initialProgress.completedChapterIds.includes(chapter.id)
    );
    return firstOpen === -1 ? 0 : firstOpen;
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const contentRef = useRef(null);

  const chapter = chapters[index];
  const isDone = completedIds.includes(chapter.id);
  const doneCount = chapters.filter((item) => completedIds.includes(item.id)).length;
  const percent = Math.round((doneCount / chapters.length) * 100);
  const allDone = doneCount === chapters.length;

  const goTo = (nextIndex) => {
    setIndex(nextIndex);
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Saves to MongoDB first; the screen only changes once the server confirms.
  const handleComplete = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const progress = await completeChapter(course.id, chapter.id);
      setCompletedIds(progress.completedChapterIds);
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-600">{course.category}</p>
          <h1 className="text-2xl font-bold text-slate-900">{course.title}</h1>
        </div>
        <div className="w-full sm:w-72">
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="text-slate-600">Progress</span>
            <span className="font-semibold text-slate-900">{percent}%</span>
          </div>
          <ProgressBar value={percent} label="Course progress" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <ChapterSidebar
          chapters={chapters}
          completedIds={completedIds}
          activeIndex={index}
          onSelect={goTo}
        />

        <div className="space-y-6">
          <article ref={contentRef} className="card scroll-mt-24 p-6 sm:p-8">
            <p className="text-sm font-medium text-slate-500">
              Chapter {index + 1} of {chapters.length}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">{chapter.title}</h2>

            <div className="mt-5 space-y-4 leading-7 text-slate-700">
              {chapter.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            {chapter.code && (
              <pre className="mt-6 overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm leading-6 text-slate-100">
                <code>{chapter.code}</code>
              </pre>
            )}

            {chapter.points.length > 0 && (
              <div className="mt-6 rounded-xl bg-indigo-50 p-5">
                <h3 className="text-sm font-semibold text-indigo-900">Key points</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-indigo-900/90">
                  {chapter.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <ChevronLeft size={18} aria-hidden="true" />
                Previous
              </button>

              {isDone ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  Chapter completed
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleComplete}
                  disabled={saving}
                >
                  <Check size={18} aria-hidden="true" />
                  {saving ? 'Saving...' : 'Mark Complete'}
                </button>
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => goTo(index + 1)}
                disabled={index === chapters.length - 1}
              >
                Next
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>

            {saveError && (
              <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                Could not save your progress: {saveError}
              </p>
            )}
          </article>

          {allDone && (
            <div className="card flex flex-col gap-4 border-indigo-200 bg-indigo-50 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-indigo-900">
                  You finished every chapter
                </h3>
                <p className="mt-1 text-sm text-indigo-900/80">
                  Take the {quiz ? `${quiz.questionCount}-question ` : ''}quiz to check what you
                  learned.
                </p>
              </div>
              <Link to={`/student/quiz/${course.id}`} className="btn-primary shrink-0">
                <ClipboardCheck size={18} aria-hidden="true" />
                Take Quiz
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Loads one course's chapters and this student's saved progress from the backend.
function LearningCourse({ courseId }) {
  const { data, loading, error, status, reload } = useApiData(
    () => fetchLearningCourse(courseId),
    [courseId]
  );

  if (loading) return <LoadingState label="Loading course..." />;

  if (status === 403) {
    return (
      <EmptyState
        title="Enroll to start learning"
        message="You need to enroll in this course before you can open its chapters."
        action={
          <Link to={`/courses/${courseId}`} className="btn-primary">
            View Course
          </Link>
        }
      />
    );
  }

  if (status === 404 || status === 400) {
    return (
      <EmptyState
        title="Course not found"
        message="We could not find that course."
        action={
          <Link to="/courses" className="btn-primary">
            Browse Courses
          </Link>
        }
      />
    );
  }

  if (error) {
    return <ErrorState title="Could not load this course" message={error} onRetry={reload} />;
  }

  const { course, progress } = data;

  if (course.chapters.length === 0) {
    return (
      <EmptyState
        title="No chapters yet"
        message="This course does not have any chapters yet. Please check back soon."
        action={
          <Link to={`/courses/${course.id}`} className="btn-primary">
            Back to Course
          </Link>
        }
      />
    );
  }

  return <CourseLearning key={course.id} course={course} initialProgress={progress} />;
}

export default function Learning() {
  const [params] = useSearchParams();
  const requestedId = params.get('course');

  // Only needed when the link has no ?course=...: we then open the student's newest enrollment.
  const { data: enrollments, loading, error, reload } = useApiData(
    () => (requestedId ? Promise.resolve([]) : fetchMyEnrollments()),
    [requestedId]
  );

  if (requestedId) return <LearningCourse courseId={requestedId} />;

  if (loading) return <LoadingState label="Loading your courses..." />;

  if (error) {
    return <ErrorState title="Could not load your courses" message={error} onRetry={reload} />;
  }

  if (enrollments.length === 0) {
    return (
      <EmptyState
        title="Nothing to learn yet"
        message="Enroll in a course and your chapters will show up here."
        action={
          <Link to="/courses" className="btn-primary">
            Browse Courses
          </Link>
        }
      />
    );
  }

  return <LearningCourse courseId={enrollments[0].course.id} />;
}
