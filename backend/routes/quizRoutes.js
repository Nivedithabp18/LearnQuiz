const express = require('express');
const {
  getQuizForCourse,
  submitQuiz,
  getMyAttempts,
  getAttempt,
} = require('../controllers/quizController');
const { protect } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every quiz route needs a logged-in STUDENT: 401 if not logged in, 403 for teachers.
router.use(protect, requireRole('student'));

router.get('/attempts/my', getMyAttempts);
router.get('/attempts/:attemptId', getAttempt);
router.get('/course/:courseId', getQuizForCourse);
router.post('/:quizId/submit', submitQuiz);

module.exports = router;
