const express = require('express');
const {
  enrollInCourse,
  getMyEnrollments,
  checkEnrollment,
} = require('../controllers/enrollmentController');
const { protect } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every enrollment route needs a logged-in STUDENT: 401 if not logged in, 403 for teachers.
router.use(protect, requireRole('student'));

router.get('/my', getMyEnrollments);
router.get('/check/:courseId', checkEnrollment);
router.post('/:courseId', enrollInCourse);

module.exports = router;
