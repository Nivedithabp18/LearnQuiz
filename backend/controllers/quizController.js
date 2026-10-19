const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { loadEnrolledCourse } = require('./learningController');
const { OBJECT_ID_PATTERN } = require('../utils/courseHelpers');
const { calculateProgress } = require('../utils/progress');
const { shapeQuizForStudent, shapeAttempt, scoreSubmission } = require('../utils/quizHelpers');

const serverError = (res, label, error) => {
  console.error(`${label}:`, error.message);
  res.status(500).json({ message: 'Server error. Please try again.' });
};

// A student may only open or submit a quiz for a course they are enrolled in
// AND have finished every chapter of. Sends the error response itself when not allowed.
const chaptersIncomplete = (res, course, progress) =>
  res.status(403).json({
    message: 'Finish all chapters of this course to unlock the quiz',
    reason: 'chapters_incomplete',
    course: { id: course._id, slug: course.slug, title: course.title },
    progress: { completedCount: progress.completedCount, totalChapters: progress.totalChapters },
  });

// GET /api/quizzes/course/:courseId   (slug or id)
// The quiz questions and options for a course. Correct answers are NOT included.
const getQuizForCourse = async (req, res) => {
  try {
    const loaded = await loadEnrolledCourse(req, res); // 400 / 404 / 403 handled inside
    if (!loaded) return;
    const { course, enrollment } = loaded;

    const progress = calculateProgress(course, enrollment);
    if (!progress.completed) return chaptersIncomplete(res, course, progress);

    const quiz = await Quiz.findOne({ courseId: course._id });
    if (!quiz) return res.status(404).json({ message: 'This course does not have a quiz yet' });

    res.json({
      quiz: shapeQuizForStudent(quiz),
      course: { id: course._id, slug: course.slug, title: course.title },
    });
  } catch (error) {
    serverError(res, 'Get quiz error', error);
  }
};

// POST /api/quizzes/:quizId/submit
// Body: { answers: [{ questionId, selectedOption }], timeTakenSeconds?, autoSubmitted? }
// Anything else in the body (a score, a pass/fail flag, a user id) is ignored.
const submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    if (!OBJECT_ID_PATTERN.test(quizId)) {
      return res.status(400).json({ message: 'Invalid quiz id' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const course = await Course.findById(quiz.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    // Same rules as fetching the quiz: enrolled, and every chapter completed.
    const enrollment = await Enrollment.findOne({ userId: req.user._id, courseId: course._id });
    if (!enrollment) {
      return res
        .status(403)
        .json({ message: 'You are not enrolled in this course', reason: 'not_enrolled' });
    }
    const progress = calculateProgress(course, enrollment);
    if (!progress.completed) return chaptersIncomplete(res, course, progress);

    const body = req.body || {};
    const result = scoreSubmission(quiz, body.answers);
    if (result.error) return res.status(400).json({ message: result.error });

    // Time taken is informational: keep it a sensible number between 0 and the time limit.
    let timeTakenSeconds = null;
    if (typeof body.timeTakenSeconds === 'number' && Number.isFinite(body.timeTakenSeconds)) {
      timeTakenSeconds = Math.min(Math.max(0, Math.round(body.timeTakenSeconds)), quiz.duration * 60);
    }

    const attempt = await QuizAttempt.create({
      userId: req.user._id, // always the logged-in user, never taken from the body
      quizId: quiz._id,
      courseId: course._id,
      quizTitle: quiz.title,
      answers: result.answers,
      totalQuestions: result.totalQuestions,
      correctAnswers: result.correctAnswers,
      incorrectAnswers: result.incorrectAnswers,
      score: result.score,
      percentage: result.percentage,
      passed: result.passed,
      passMark: result.passMark,
      timeTakenSeconds,
      autoSubmitted: body.autoSubmitted === true,
    });

    res.status(201).json({
      message: 'Quiz submitted',
      attempt: shapeAttempt(attempt, course),
    });
  } catch (error) {
    serverError(res, 'Submit quiz error', error);
  }
};

// GET /api/quizzes/attempts/my
// Every attempt of the logged-in student, newest first.
const getMyAttempts = async (req, res) => {
  try {
    // Filtered by the logged-in user, so nobody can list another student's attempts.
    const attempts = await QuizAttempt.find({ userId: req.user._id })
      .populate('courseId', 'slug title')
      .sort({ submittedAt: -1 });

    res.json({
      count: attempts.length,
      attempts: attempts.map((attempt) => shapeAttempt(attempt, attempt.courseId)),
    });
  } catch (error) {
    serverError(res, 'Get attempts error', error);
  }
};

// GET /api/quizzes/attempts/:attemptId
// One of the logged-in student's own attempts. Someone else's attempt looks like "not found".
const getAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    if (!OBJECT_ID_PATTERN.test(attemptId)) {
      return res.status(400).json({ message: 'Invalid attempt id' });
    }

    const attempt = await QuizAttempt.findOne({ _id: attemptId, userId: req.user._id }).populate(
      'courseId',
      'slug title'
    );
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    res.json({ attempt: shapeAttempt(attempt, attempt.courseId) });
  } catch (error) {
    serverError(res, 'Get attempt error', error);
  }
};

module.exports = { getQuizForCourse, submitQuiz, getMyAttempts, getAttempt };
