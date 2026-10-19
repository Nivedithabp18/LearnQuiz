import { Link, useSearchParams } from 'react-router-dom';
import { Award, ClipboardList, Info, XCircle } from 'lucide-react';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import ScoreRing from '../components/ScoreRing';
import useApiData from '../hooks/useApiData';
import { fetchAttempt, fetchLatestAttempt } from '../services/quizApi';
import { formatDate, formatTime } from '../utils/format';

export default function QuizResult() {
  const [params] = useSearchParams();
  const attemptId = params.get('attempt');
  // The server only returns attempts that belong to the logged-in student.
  const { data: attempt, loading, error, status, reload } = useApiData(
    () => (attemptId ? fetchAttempt(attemptId) : fetchLatestAttempt()),
    [attemptId]
  );

  if (loading) return <LoadingState label="Loading your result..." />;

  if (error && status !== 404 && status !== 400) {
    return <ErrorState title="Could not load your result" message={error} onRetry={reload} />;
  }

  if (!attempt) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No result to show"
        message="Take a quiz and your result will appear here."
        action={
          <Link to="/student" className="btn-primary">
            Go to Dashboard
          </Link>
        }
      />
    );
  }

  const { passed } = attempt;
  const StatusIcon = passed ? Award : XCircle;

  const stats = [
    { label: 'Total questions', value: attempt.total },
    { label: 'Correct answers', value: attempt.correct },
    { label: 'Incorrect answers', value: attempt.incorrect },
    { label: 'Score', value: `${attempt.score} / ${attempt.total}` },
  ];

  return (
    <div className="card mx-auto max-w-2xl p-6 text-center sm:p-10">
      <span
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
          passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
        }`}
      >
        <StatusIcon size={28} aria-hidden="true" />
      </span>

      <div className="mt-4 flex items-center justify-center gap-2">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {passed ? 'You passed' : 'You did not pass'}
        </h1>
        <Badge tone={passed ? 'emerald' : 'rose'}>{passed ? 'Pass' : 'Fail'}</Badge>
      </div>
      <p className="mt-2 text-slate-600">
        {attempt.quizTitle} &middot; {formatDate(attempt.date)}
      </p>

      <div className="mt-8 flex justify-center">
        <ScoreRing percentage={attempt.percentage} passed={passed} />
      </div>
      <p className="mt-3 text-sm text-slate-600">
        You scored <span className="font-semibold text-slate-900">{attempt.percentage}%</span>. The
        pass mark is {attempt.passMark}%.
      </p>

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">{stat.label}</dt>
            <dd className="mt-1 text-xl font-semibold text-slate-900">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-sm text-slate-500">
        Time taken: {formatTime(attempt.timeTakenSeconds ?? 0)}
      </p>

      {attempt.autoSubmitted && (
        <p
          role="status"
          className="mx-auto mt-4 flex max-w-md items-start justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Time ran out, so your quiz was submitted automatically.
        </p>
      )}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to={`/student/quiz/${attempt.courseId}`} className="btn-primary">
          Retry Quiz
        </Link>
        <Link to={`/courses/${attempt.courseId}`} className="btn-secondary">
          Back to Course
        </Link>
        <Link to="/student" className="btn-secondary">
          Dashboard
        </Link>
      </div>

      {attempt.courseMissing && (
        <p className="mt-4 text-xs text-slate-400">The original course is no longer available.</p>
      )}
    </div>
  );
}
