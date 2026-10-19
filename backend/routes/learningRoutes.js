const express = require('express');
const {
  getLearningCourse,
  getCourseProgress,
  completeChapter,
} = require('../controllers/learningController');
const { protect } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every learning route needs a logged-in STUDENT: 401 if not logged in, 403 for teachers.
router.use(protect, requireRole('student'));

router.get('/:courseId', getLearningCourse);
router.get('/:courseId/progress', getCourseProgress);
router.post('/:courseId/chapters/:chapterId/complete', completeChapter);

module.exports = router;
