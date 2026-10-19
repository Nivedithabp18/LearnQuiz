import { Link, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import QuizRunner from '../components/QuizRunner';
import useApiData from '../hooks/useApiData';
import { fetchQuizForCourse } from '../services/quizApi';

export default function Quiz() {
  const { courseId } = useParams();
  // The server decides whether this student may take the quiz (enrolled + every chapter done)
  // and only sends the questions if so. Correct answers are never sent.
  const { data, loading, error, status, errorData, reload } = useApiData(
    () => fetchQuizForCourse(courseId),
    [courseId]
  );

  if (loading) return <LoadingState label="Loading quiz..." />;

  if (status === 403 && errorData?.reason === 'chapters_incomplete') {
    const { progress, course } = errorData;
    return (
      <EmptyState
        icon={Lock}
        title="Finish the chapters first"
        message={`Complete all ${progress.totalChapters} chapters of ${course.title} to unlock the quiz. You have completed ${progress.completedCount}.`}
        action={
          <Link to={`/student/learning?course=${courseId}`} className="btn-primary">
            Continue Learning
          </Link>
        }
      />
    );
  }

  if (status === 403) {
    return (
      <EmptyState
        title="Enroll to take this quiz"
        message="Enroll in this course and finish its chapters to unlock the quiz."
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
        title="Quiz not found"
        message="There is no quiz for this course."
        action={
          <Link to="/courses" className="btn-primary">
            Browse Courses
          </Link>
        }
      />
    );
  }

  if (error) {
    return <ErrorState title="Could not load the quiz" message={error} onRetry={reload} />;
  }

  return <QuizRunner key={data.quiz.id} course={data.course} quiz={data.quiz} />;
}
