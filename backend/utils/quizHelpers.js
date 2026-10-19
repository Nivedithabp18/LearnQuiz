const Quiz = require('../models/Quiz');

// ---------------------------------------------------------------------------
// What students are allowed to see. Each shape lists its fields one by one
// (no spreading a whole document), so correctAnswer can never leak by accident.
// ---------------------------------------------------------------------------

// A quiz with its questions but WITHOUT the correct answers.
const shapeQuizForStudent = (quiz) => ({
  id: quiz._id,
  courseId: quiz.courseId,
  title: quiz.title,
  duration: quiz.duration,
  passMark: quiz.passMark,
  questions: quiz.questions.map((question) => ({
    id: question._id,
    questionText: question.questionText,
    options: question.options,
  })),
});

// Short facts about a quiz, safe to show to anyone (used on course pages).
const shapeQuizSummary = (quiz) => ({
  id: quiz._id,
  title: quiz.title,
  questionCount: quiz.questions.length,
  durationMinutes: quiz.duration,
  passMark: quiz.passMark,
});

const findQuizSummaryForCourse = async (course) => {
  const quiz = await Quiz.findOne({ courseId: course._id });
  return quiz ? shapeQuizSummary(quiz) : null;
};

// A saved attempt. Answers (and correct answers) are deliberately not included.
// `course` is the Course document (or null if it was deleted).
const shapeAttempt = (attempt, course) => ({
  id: attempt._id,
  quizId: attempt.quizId,
  quizTitle: attempt.quizTitle,
  courseId: course ? course._id : null,
  courseSlug: course ? course.slug : null,
  courseTitle: course ? course.title : null,
  totalQuestions: attempt.totalQuestions,
  correctAnswers: attempt.correctAnswers,
  incorrectAnswers: attempt.incorrectAnswers,
  score: attempt.score,
  percentage: attempt.percentage,
  passed: attempt.passed,
  passMark: attempt.passMark,
  timeTakenSeconds: attempt.timeTakenSeconds,
  autoSubmitted: attempt.autoSubmitted,
  submittedAt: attempt.submittedAt,
});

// ---------------------------------------------------------------------------
// Scoring. Only the answers are taken from the browser. The score, percentage and
// pass/fail result are always calculated here, from the correct answers in the database.
// ---------------------------------------------------------------------------

const OPTION_COUNT = 4;

// Returns { error } for a bad submission, or the checked answers plus the result.
const scoreSubmission = (quiz, submittedAnswers) => {
  const questions = quiz.questions || [];
  if (questions.length === 0) return { error: 'This quiz has no questions' };

  // No answers at all is allowed (for example the timer ran out before anything was picked).
  const items = submittedAnswers === undefined || submittedAnswers === null ? [] : submittedAnswers;
  if (!Array.isArray(items)) return { error: 'answers must be a list' };
  if (items.length > questions.length) return { error: 'Too many answers submitted' };

  const questionsById = new Map(questions.map((question) => [String(question._id), question]));
  const picked = new Map(); // questionId -> chosen option

  for (const item of items) {
    if (!item || typeof item !== 'object' || typeof item.questionId !== 'string') {
      return { error: 'Each answer needs a questionId' };
    }
    const questionId = item.questionId.toLowerCase();
    if (!questionsById.has(questionId)) {
      return { error: 'An answer refers to a question that is not in this quiz' };
    }
    if (picked.has(questionId)) {
      return { error: 'Each question can only be answered once' };
    }

    const option = item.selectedOption;
    if (option === null || option === undefined) {
      continue; // left blank: counts as incorrect
    }
    if (!Number.isInteger(option) || option < 0 || option >= OPTION_COUNT) {
      return { error: `selectedOption must be a whole number from 0 to ${OPTION_COUNT - 1}` };
    }
    picked.set(questionId, option);
  }

  let correct = 0;
  const answers = questions.map((question) => {
    const selectedOption = picked.has(String(question._id)) ? picked.get(String(question._id)) : null;
    if (selectedOption !== null && selectedOption === question.correctAnswer) correct += 1;
    return { questionId: question._id, selectedOption };
  });

  const total = questions.length;
  const passMark = quiz.passMark || 50;

  return {
    answers,
    totalQuestions: total,
    correctAnswers: correct,
    incorrectAnswers: total - correct,
    score: correct,
    percentage: Math.round((correct / total) * 100),
    passed: (correct / total) * 100 >= passMark,
    passMark,
  };
};

module.exports = {
  shapeQuizForStudent,
  shapeQuizSummary,
  findQuizSummaryForCourse,
  shapeAttempt,
  scoreSubmission,
};
