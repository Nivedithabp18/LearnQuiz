import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Layers, LogOut, Pencil, Plus, Users } from 'lucide-react';
import Badge, { DifficultyBadge } from '../components/Badge';
import CourseIcon from '../components/CourseIcon';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { fetchTeacherCourses, fetchTeacherStats } from '../services/teacherApi';
import { formatDate, getFirstName } from '../utils/format';

// Course management and quiz creation come in later stages.
export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Two separate requests, so each section can load or fail on its own.
  // The server only ever returns this teacher's own courses and enrollments.
  const stats = useApiData(fetchTeacherStats);
  const courses = useApiData(fetchTeacherCourses);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const summary = stats.data?.stats;
  const recent = stats.data?.recentEnrollments ?? [];
  const courseList = courses.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome, {getFirstName(user.name)}
          </h1>
          <p className="mt-1 text-slate-600">Here is how your courses are doing.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" />
          Log out
        </button>
      </div>

      {/* Summary cards */}
      {stats.loading ? (
        <LoadingState label="Loading your numbers..." />
      ) : stats.error ? (
        <ErrorState title="Could not load your numbers" message={stats.error} onRetry={stats.reload} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={BookOpen} label="My courses" value={summary.totalCourses} />
          <StatCard icon={Users} label="Student enrollments" value={summary.totalEnrollments} />
          <StatCard icon={CheckCircle2} label="Published" value={summary.publishedCourses} />
          <StatCard icon={Pencil} label="Drafts" value={summary.draftCourses} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* My Courses */}
        <section className="lg:col-span-2" aria-labelledby="my-courses-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="my-courses-heading" className="text-lg font-semibold text-slate-900">
              My Courses
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link to="/teacher/courses" className="btn-secondary btn-sm">
                Manage courses
              </Link>
              <Link to="/teacher/courses/new" className="btn-primary btn-sm">
                <Plus size={16} aria-hidden="true" />
                Create Course
              </Link>
            </div>
          </div>

          {courses.loading ? (
            <LoadingState label="Loading your courses..." />
          ) : courses.error ? (
            <ErrorState
              title="Could not load your courses"
              message={courses.error}
              onRetry={courses.reload}
            />
          ) : courseList.length === 0 ? (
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
            <ul className="mt-4 space-y-4">
              {courseList.map((course) => (
                <li key={course.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <CourseIcon category={course.category} />
                      </span>
                      <div>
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
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Layers size={14} aria-hidden="true" />
                            {course.chapterCount} {course.chapterCount === 1 ? 'chapter' : 'chapters'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{course.enrollmentCount}</p>
                      <p className="text-xs text-slate-500">
                        {course.enrollmentCount === 1 ? 'enrollment' : 'enrollments'}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent enrollments */}
        <section aria-labelledby="recent-enrollments-heading">
          <h2 id="recent-enrollments-heading" className="text-lg font-semibold text-slate-900">
            Recent enrollments
          </h2>

          {stats.loading ? (
            <LoadingState label="Loading..." />
          ) : stats.error ? (
            <ErrorState
              title="Could not load recent activity"
              message={stats.error}
              onRetry={stats.reload}
            />
          ) : recent.length === 0 ? (
            <div className="card mt-4 p-5 text-sm text-slate-600">No enrollments yet.</div>
          ) : (
            <ul className="card mt-4 divide-y divide-slate-100">
              {recent.map((item) => (
                <li key={item.id} className="p-4">
                  <p className="text-sm text-slate-900">
                    <span className="font-medium">{item.studentName}</span> enrolled in{' '}
                    <span className="font-medium">{item.courseTitle}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{formatDate(item.enrolledAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
