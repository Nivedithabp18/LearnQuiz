const Course = require('../models/Course');
const { findCourseByIdOrSlug, shapeCourse } = require('../utils/courseHelpers');
const { findQuizSummaryForCourse } = require('../utils/quizHelpers');

// GET /api/courses
const getCourses = async (req, res) => {
  try {
    // $ne 'draft' also matches courses that have no status yet (they count as published).
    const courses = await Course.find({ status: { $ne: 'draft' } }).sort({ createdAt: 1, _id: 1 });
    res.json({
      count: courses.length,
      courses: courses.map((course) => shapeCourse(course)),
    });
  } catch (error) {
    console.error('Get courses error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/courses/:id   (":id" can be the MongoDB id or the course slug)
const getCourseById = async (req, res) => {
  try {
    const course = await findCourseByIdOrSlug(req.params.id);

    if (!course || course.status === 'draft') {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Quiz facts only (question count, time limit, pass mark). No questions, no answers.
    const quiz = await findQuizSummaryForCourse(course);
    res.json({ course: { ...shapeCourse(course, { full: true }), quiz } });
  } catch (error) {
    console.error('Get course error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

module.exports = { getCourses, getCourseById };
