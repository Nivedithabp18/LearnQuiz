import CourseCard from '../components/CourseCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import useApiData from '../hooks/useApiData';
import useEnrollmentMap from '../hooks/useEnrollmentMap';
import { fetchCourses } from '../services/courseApi';

export default function Courses() {
  const { data: courses, loading, error, reload } = useApiData(fetchCourses);
  const enrollmentMap = useEnrollmentMap();

  return (
    <div className="bg-slate-50">
      <div className="page-container py-12">
        <h1 className="text-3xl font-bold text-slate-900">Courses</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Choose a course, learn it chapter by chapter, then take the quiz to check your
          understanding.
        </p>

        {loading && <LoadingState label="Loading courses..." />}

        {!loading && error && (
          <ErrorState title="Could not load courses" message={error} onRetry={reload} />
        )}

        {!loading && !error && courses.length === 0 && (
          <EmptyState
            title="No courses yet"
            message="There are no courses available right now. Please check back soon."
          />
        )}

        {!loading && !error && courses.length > 0 && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} enrollment={enrollmentMap.get(course.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
