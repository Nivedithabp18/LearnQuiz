import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, ClipboardList } from 'lucide-react';
import Badge from '../components/Badge';
import CourseIcon from '../components/CourseIcon';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import ProgressBar from '../components/ProgressBar';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { fetchMyEnrollments } from '../services/enrollmentApi';
import { fetchMyAttempts } from '../services/quizApi';
import { formatDate, getFirstName } from '../utils/format';

export default function StudentDashboard() {
  const { user } = useAuth();

  // Enrolled courses, chapter progress and quiz attempts all come from MongoDB.
  const { data: enrollments, loading, error, reload } = useApiData(fetchMyEnrollments);
  const ready = !loading && !error;
  const enrolledCourses = (enrollments ?? []).map((enrollment) => ({
    ...enrollment.course,
    enrollment,
  }));
  const {
    data: attemptList,
    loading: loadingAttempts,
    error: attemptsError,
    reload: reloadAttempts,
  } = useApiData(fetchMyAttempts);
  const attempts = attemptList ?? [];
  const attemptsReady = !loadingAttempts && !attemptsError;
  const passedCourseIds = new Set(attempts.filter((attempt) => attempt.passed).map((a) => a.courseId));
  // A course counts as completed when every chapter is done and its quiz was passed.
  const completedCount = enrolledCourses.filter(
    (course) => course.enrollment.completed && passedCourseIds.has(course.id)
  ).length;
  const latest = attempts[0] ?? null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Welcome back, {getFirstName(user.name)}
        </h1>
        <p className="mt-1 text-slate-600">Here is where you stand today.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BookOpen} label="Enrolled courses" value={ready ? enrolledCourses.length : '-'} />
        <StatCard icon={CheckCircle2} label="Completed courses" value={ready && attemptsReady ? completedCount : '-'} />
        <StatCard icon={ClipboardList} label="Quiz attempts" value={attemptsReady ? attempts.length : '-'} />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="progress-heading">
          <h2 id="progress-heading" className="text-lg font-semibold text-slate-900">
            Course progress
          </h2>

          {loading ? (
            <LoadingState label="Loading your courses..." />
          ) : error ? (
            <ErrorState title="Could not load your courses" message={error} onRetry={reload} />
          ) : enrolledCourses.length === 0 ? (
            <EmptyState
              title="You have not enrolled in a course yet"
              message="Pick a course to start learning and track your progress here."
              action={
                <Link to="/courses" className="btn-primary">
                  Browse Courses
                </Link>
              }
            />
          ) : (
            <ul className="mt-4 space-y-4">
              {enrolledCourses.map((course) => {
                const { enrollment } = course;
                const progress = {
                  completed: enrollment.completedCount,
                  total: enrollment.totalChapters,
                  percent: enrollment.progress,
                };
                const completed = enrollment.completed && passedCourseIds.has(course.id);
                const chaptersDone = progress.percent === 100;
                const hasAttempts = attempts.some((attempt) => attempt.courseId === course.id);

                return (
                  <li key={course.id} className="card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <CourseIcon category={course.category} />
                        </span>
                        <div>
                          <h3 className="font-semibold text-slate-900">{course.title}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-slate-500">{course.category}</span>
                            {completed && <Badge tone="emerald">Completed</Badge>}
                          </div>
                        </div>
                      </div>

                      {chaptersDone ? (
                        <Link to={`/student/quiz/${course.id}`} className="btn-primary btn-sm">
                          {hasAttempts ? 'Retake Quiz' : 'Take Quiz'}
                        </Link>
                      ) : (
                        <Link
                          to={`/student/learning?course=${course.id}`}
                          className="btn-secondary btn-sm"
                        >
                          Continue Learning
                        </Link>
                      )}
                    </div>

                    <ProgressBar value={progress.percent} label={`${course.title} progress`} className="mt-4" />
                    <p className="mt-2 text-xs text-slate-500">
                      {progress.completed} of {progress.total} chapters complete ({progress.percent}%)
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="text-lg font-semibold text-slate-900">
            Recent quiz result
          </h2>

          {loadingAttempts ? (
            <LoadingState label="Loading..." />
          ) : attemptsError ? (
            <ErrorState
              title="Could not load quiz results"
              message={attemptsError}
              onRetry={reloadAttempts}
            />
          ) : latest ? (
            <div className="card mt-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{latest.quizTitle}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {latest.courseTitle} &middot; {formatDate(latest.date)}
                  </p>
                </div>
                <Badge tone={latest.passed ? 'emerald' : 'rose'}>
                  {latest.passed ? 'Pass' : 'Fail'}
                </Badge>
              </div>

              <div className="mt-5 flex items-end gap-3">
                <span className="text-4xl font-bold text-slate-900">{latest.percentage}%</span>
                <span className="pb-1 text-sm text-slate-500">
                  {latest.score} / {latest.total} correct
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/student/result?attempt=${latest.id}`} className="btn-secondary btn-sm">
                  <Award size={16} aria-hidden="true" />
                  View Result
                </Link>
                <Link to="/student/quizzes" className="btn-ghost btn-sm">
                  All attempts
                </Link>
              </div>
            </div>
          ) : (
            <div className="card mt-4 p-5 text-sm text-slate-600">
              No quiz attempts yet. Finish all chapters of a course to unlock its quiz.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
