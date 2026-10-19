const Enrollment = require('../models/Enrollment');
const { isValidCourseRef, findCourseByIdOrSlug, shapeCourse } = require('../utils/courseHelpers');
const { calculateProgress } = require('../utils/progress');

// Only these fields are sent back. The student's own id is not needed in the response.
// `progress` (percent) and `completed` keep their old names but are now worked out from the
// chapters the student really completed.
const shapeEnrollment = (enrollment, course) => {
  const progress = calculateProgress(course, enrollment);
  return {
    id: enrollment._id,
    enrolledAt: enrollment.enrolledAt,
    progress: progress.percent,
    completed: progress.completed,
    completedChapterIds: progress.completedChapterIds,
    completedCount: progress.completedCount,
    totalChapters: progress.totalChapters,
    course: shapeCourse(course),
  };
};

// Looks up the course from the URL. Sends the error response itself and returns null when it fails.
const loadCourse = async (req, res) => {
  const { courseId } = req.params;

  if (!isValidCourseRef(courseId)) {
    res.status(400).json({ message: 'Invalid course id' });
    return null;
  }

  const course = await findCourseByIdOrSlug(courseId);
  if (!course) {
    res.status(404).json({ message: 'Course not found' });
    return null;
  }

  return course;
};

// POST /api/enrollment/:courseId   (":courseId" can be the MongoDB id or the slug)
const enrollInCourse = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can enroll in courses' });
    }

    const course = await loadCourse(req, res);
    if (!course) return;

    // Draft courses are not open for new enrollment (students who are already in one keep access).
    if (course.status === 'draft') {
      return res.status(404).json({ message: 'Course not found' });
    }

    const alreadyEnrolled = await Enrollment.findOne({ userId: req.user._id, courseId: course._id });
    if (alreadyEnrolled) {
      return res.status(409).json({ message: 'You are already enrolled in this course' });
    }

    const enrollment = await Enrollment.create({ userId: req.user._id, courseId: course._id });

    res.status(201).json({
      message: 'Enrolled successfully',
      enrollment: shapeEnrollment(enrollment, course),
    });
  } catch (error) {
    // 11000 = duplicate key. The unique index catches two requests arriving at the same moment.
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You are already enrolled in this course' });
    }
    console.error('Enroll error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/enrollment/my
const getMyEnrollments = async (req, res) => {
  try {
    // Always filtered by the logged-in user, so nobody can read another student's records.
    const enrollments = await Enrollment.find({ userId: req.user._id })
      .populate('courseId')
      .sort({ enrolledAt: -1 });

    // If a course was deleted, its enrollment has no course to show, so skip it.
    const items = enrollments
      .filter((enrollment) => enrollment.courseId)
      .map((enrollment) => shapeEnrollment(enrollment, enrollment.courseId));

    res.json({ count: items.length, enrollments: items });
  } catch (error) {
    console.error('Get enrollments error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/enrollment/check/:courseId
const checkEnrollment = async (req, res) => {
  try {
    const course = await loadCourse(req, res);
    if (!course) return;

    const enrollment = await Enrollment.findOne({ userId: req.user._id, courseId: course._id });

    res.json({
      enrolled: Boolean(enrollment),
      enrollment: enrollment ? shapeEnrollment(enrollment, course) : null,
    });
  } catch (error) {
    console.error('Check enrollment error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

module.exports = { enrollInCourse, getMyEnrollments, checkEnrollment };
