import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ListChecks, Timer, TrendingUp } from 'lucide-react';
import CourseCard from '../components/CourseCard';
import FeatureCard from '../components/FeatureCard';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import useApiData from '../hooks/useApiData';
import useEnrollmentMap from '../hooks/useEnrollmentMap';
import { fetchCourses } from '../services/courseApi';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from '../utils/roles';

const features = [
  {
    icon: BookOpen,
    title: 'Structured courses',
    text: 'Short, focused courses split into chapters you can finish one at a time.',
  },
  {
    icon: ListChecks,
    title: 'Practice with quizzes',
    text: 'Test what you learned with multiple-choice quizzes for every course.',
  },
  {
    icon: Timer,
    title: 'Instant results',
    text: 'See your score, percentage, and pass or fail result as soon as you submit.',
  },
  {
    icon: TrendingUp,
    title: 'Track your progress',
    text: 'Pick up where you left off and watch your progress grow chapter by chapter.',
  },
];

const previewOptions = ['$eq', '$in', '$gt', '$lt'];

function QuizPreview() {
  return (
    <div className="card mx-auto w-full max-w-md p-6" aria-hidden="true">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-500">Question 3 of 5</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
          <Timer size={14} />
          03:42
        </span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-100">
        <div className="h-2 w-3/5 rounded-full bg-indigo-600" />
      </div>
      <p className="mt-5 font-semibold text-slate-900">
        Which operator matches values greater than a given number?
      </p>
      <ul className="mt-4 space-y-2.5">
        {previewOptions.map((option, index) => {
          const selected = option === '$gt';
          return (
            <li
              key={option}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                selected
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                  : 'border-slate-200 text-slate-700'
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {String.fromCharCode(65 + index)}
              </span>
              {option}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { data: courses, loading, error, reload } = useApiData(fetchCourses);
  const popularCourses = (courses ?? []).slice(0, 4);
  const enrollmentMap = useEnrollmentMap();

  return (
    <>
      <section className="border-b border-slate-100 bg-indigo-50/50">
        <div className="page-container grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Learn. Practice. Improve.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
              Work through short chapters, take a timed quiz, and see exactly where you stand.
              LearnQuiz keeps your courses, quizzes, and results in one place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/courses" className="btn-primary">
                Explore Courses
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to={user ? homePathFor(user.role) : '/register'} className="btn-secondary">
                {user ? 'Go to Dashboard' : 'Get Started'}
              </Link>
            </div>
          </div>

          <QuizPreview />
        </div>
      </section>

      <section className="page-container py-16">
        <h2 className="text-2xl font-bold text-slate-900">Everything you need to study</h2>
        <p className="mt-2 max-w-2xl text-slate-600">
          Learn a topic, check your understanding, and keep moving forward.
        </p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-16">
        <div className="page-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Popular Courses</h2>
              <p className="mt-2 text-slate-600">Pick a course and start with chapter one.</p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800"
            >
              View all courses
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading && <LoadingState label="Loading courses..." />}

          {!loading && error && (
            <ErrorState title="Could not load courses" message={error} onRetry={reload} />
          )}

          {!loading && !error && (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {popularCourses.map((course) => (
                <CourseCard key={course.id} course={course} enrollment={enrollmentMap.get(course.id)} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
