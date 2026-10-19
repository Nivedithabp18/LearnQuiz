import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import useApiData from '../hooks/useApiData';
import { fetchMyAttempts } from '../services/quizApi';
import { formatDate } from '../utils/format';

export default function QuizHistory() {
  // Newest first, straight from MongoDB. Only this student's attempts are returned.
  const { data, loading, error, reload } = useApiData(fetchMyAttempts);
  const attempts = data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Quiz History</h1>
        <p className="mt-1 text-slate-600">Every quiz you have taken, newest first.</p>
      </div>

      {loading ? (
        <LoadingState label="Loading your quiz history..." />
      ) : error ? (
        <ErrorState title="Could not load your quiz history" message={error} onRetry={reload} />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No quiz attempts yet"
          message="Finish a course's chapters, take its quiz, and your attempts will be listed here."
          action={
            <Link to="/student" className="btn-primary">
              Go to Dashboard
            </Link>
          }
        />
      ) : (
        <>
          {/* Table for tablets and desktops */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Quiz</th>
                  <th scope="col" className="px-5 py-3 font-medium">Course</th>
                  <th scope="col" className="px-5 py-3 font-medium">Score</th>
                  <th scope="col" className="px-5 py-3 font-medium">Percentage</th>
                  <th scope="col" className="px-5 py-3 font-medium">Result</th>
                  <th scope="col" className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((attempt) => (
                  <tr key={attempt.id}>
                    <td className="px-5 py-4">
                      <Link
                        to={`/student/result?attempt=${attempt.id}`}
                        className="font-medium text-indigo-700 hover:text-indigo-800"
                      >
                        {attempt.quizTitle}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{attempt.courseTitle}</td>
                    <td className="px-5 py-4 text-slate-900">
                      {attempt.score} / {attempt.total}
                    </td>
                    <td className="px-5 py-4 text-slate-900">{attempt.percentage}%</td>
                    <td className="px-5 py-4">
                      <Badge tone={attempt.passed ? 'emerald' : 'rose'}>
                        {attempt.passed ? 'Pass' : 'Fail'}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(attempt.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards for phones */}
          <ul className="space-y-3 md:hidden">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/student/result?attempt=${attempt.id}`}
                      className="font-semibold text-indigo-700"
                    >
                      {attempt.quizTitle}
                    </Link>
                    <p className="mt-0.5 text-sm text-slate-500">{attempt.courseTitle}</p>
                  </div>
                  <Badge tone={attempt.passed ? 'emerald' : 'rose'}>
                    {attempt.passed ? 'Pass' : 'Fail'}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Score</dt>
                    <dd className="font-medium text-slate-900">
                      {attempt.score} / {attempt.total}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Percentage</dt>
                    <dd className="font-medium text-slate-900">{attempt.percentage}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Date</dt>
                    <dd className="font-medium text-slate-900">{formatDate(attempt.date)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
