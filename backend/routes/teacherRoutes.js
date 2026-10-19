const express = require('express');
const { getDashboard, getStats, getMyCourses } = require('../controllers/teacherController');
const {
  createCourse,
  getOwnedCourse,
  updateCourse,
  setCourseStatus,
} = require('../controllers/teacherCourseController');
const { protect } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every teacher route needs a logged-in TEACHER: 401 if not logged in, 403 for students.
router.use(protect, requireRole('teacher'));

router.get('/dashboard', getDashboard);
router.get('/stats', getStats);
router.get('/courses', getMyCourses);
router.post('/courses', createCourse);
router.get('/courses/:courseId', getOwnedCourse);
router.patch('/courses/:courseId', updateCourse);
router.patch('/courses/:courseId/status', setCourseStatus);

module.exports = router;
