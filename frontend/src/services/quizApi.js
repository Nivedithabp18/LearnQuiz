// Quizzes and quiz attempts (MongoDB). All calls need the logged-in student's token.
// The server never sends correct answers, and it calculates every score itself.

import { apiRequest } from './api';
import { getToken } from './authService';

const encode = encodeURIComponent;

// Shapes the API's quiz into what the quiz page uses (time limit in seconds, `text` for the question).
const normalizeQuiz = (quiz) => ({
  id: quiz.id,
  title: quiz.title,
  timeLimitSeconds: quiz.duration * 60,
  passMark: quiz.passMark,
  questions: quiz.questions.map((question) => ({
    id: question.id,
    text: question.questionText,
    options: question.options,
  })),
});

// Shapes an attempt so the Result, History and Dashboard pages can use short names.
// `courseId` is the course slug (the same id used in the app's links).
const normalizeAttempt = (attempt) => ({
  id: attempt.id,
  quizId: attempt.quizId,
  quizTitle: attempt.quizTitle,
  courseId: attempt.courseSlug || attempt.courseId,
  courseTitle: attempt.courseTitle || 'Unknown course',
  courseMissing: !attempt.courseSlug,
  total: attempt.totalQuestions,
  correct: attempt.correctAnswers,
  incorrect: attempt.incorrectAnswers,
  score: attempt.score,
  percentage: attempt.percentage,
  passed: attempt.passed,
  passMark: attempt.passMark,
  timeTakenSeconds: attempt.timeTakenSeconds,
  autoSubmitted: attempt.autoSubmitted,
  date: attempt.submittedAt,
});

// The quiz for a course. Fails with status 403 when the student is not enrolled
// (data.reason = 'not_enrolled') or has not finished every chapter (data.reason = 'chapters_incomplete').
export async function fetchQuizForCourse(courseId) {
  const data = await apiRequest(`/quizzes/course/${encode(courseId)}`, { token: getToken() });
  return {
    quiz: normalizeQuiz(data.quiz),
    course: { id: data.course.slug || data.course.id, title: data.course.title },
  };
}

// Sends the chosen answers. Only the answers (and the time taken) are used by the server;
// the score and pass/fail result are calculated there and come back in the returned attempt.
//   answers = [{ questionId, selectedOption }]
export async function submitQuiz(quizId, { answers, timeTakenSeconds, autoSubmitted }) {
  const data = await apiRequest(`/quizzes/${encode(quizId)}/submit`, {
    method: 'POST',
    token: getToken(),
    body: { answers, timeTakenSeconds, autoSubmitted },
  });
  return normalizeAttempt(data.attempt);
}

// Every attempt of the logged-in student, newest first.
export async function fetchMyAttempts() {
  const data = await apiRequest('/quizzes/attempts/my', { token: getToken() });
  return data.attempts.map(normalizeAttempt);
}

// One of the student's own attempts. Fails with 404 if it is not theirs.
export async function fetchAttempt(attemptId) {
  const data = await apiRequest(`/quizzes/attempts/${encode(attemptId)}`, { token: getToken() });
  return normalizeAttempt(data.attempt);
}

// The newest attempt, or null if the student has none yet.
export async function fetchLatestAttempt() {
  const attempts = await fetchMyAttempts();
  return attempts[0] ?? null;
}
