const Enrollment = require('../models/Enrollment');
const {
  OBJECT_ID_PATTERN,
  isValidCourseRef,
  findCourseByIdOrSlug,
  shapeCourse,
} = require('../utils/courseHelpers');
const { calculateProgress } = require('../utils/progress');
const { findQuizSummaryForCourse } = require('../utils/quizHelpers');

// Finds the course from the URL AND checks that the logged-in student is enrolled in it.
// Sends the error response itself and returns null when something is wrong:
//   400 bad id, 404 no such course, 403 not enrolled.
const loadEnrolledCourse = async (req, res) => {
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

  // Always filtered by the logged-in user: a student can only ever load their own enrollment.
  const enrollment = await Enrollment.findOne({ userId: req.user._id, courseId: course._id });
  if (!enrollment) {
    res.status(403).json({ message: 'You are not enrolled in this course', reason: 'not_enrolled' });
    return null;
  }

  return { course, enrollment };
};

// GET /api/learning/:courseId
// The course with all chapter content, plus this student's progress.
const getLearningCourse = async (req, res) => {
  try {
    const loaded = await loadEnrolledCourse(req, res);
    if (!loaded) return;
    const { course, enrollment } = loaded;

    res.json({
      course: { ...shapeCourse(course, { full: true }), quiz: await findQuizSummaryForCourse(course) },
      progress: calculateProgress(course, enrollment),
    });
  } catch (error) {
    console.error('Get learning course error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/learning/:courseId/progress
const getCourseProgress = async (req, res) => {
  try {
    const loaded = await loadEnrolledCourse(req, res);
    if (!loaded) return;

    res.json({ progress: calculateProgress(loaded.course, loaded.enrollment) });
  } catch (error) {
    console.error('Get progress error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// POST /api/learning/:courseId/chapters/:chapterId/complete
// Marking the same chapter twice is safe: it is stored once and the second call says so.
const completeChapter = async (req, res) => {
  try {
    const loaded = await loadEnrolledCourse(req, res);
    if (!loaded) return;
    const { course, enrollment } = loaded;

    const { chapterId } = req.params;
    if (!OBJECT_ID_PATTERN.test(chapterId)) {
      return res.status(400).json({ message: 'Invalid chapter id' });
    }

    // The chapter must belong to THIS course.
    const chapter = course.chapters.find(
      (item) => String(item._id) === chapterId.toLowerCase()
    );
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found in this course' });
    }

    const alreadyCompleted = (enrollment.completedChapters || []).some(
      (id) => String(id) === String(chapter._id)
    );

    // $addToSet adds the id only if it is not already there, so duplicates cannot happen
    // even when two requests arrive together. The filter includes userId, so only the
    // student's own enrollment can be changed.
    const updated = await Enrollment.findOneAndUpdate(
      { _id: enrollment._id, userId: req.user._id },
      { $addToSet: { completedChapters: chapter._id } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    // Save the worked-out percentage and completed flag on the enrollment too.
    const progress = calculateProgress(course, updated);
    await Enrollment.updateOne(
      { _id: updated._id },
      { $set: { progress: progress.percent, completed: progress.completed } }
    );

    res.json({
      message: alreadyCompleted ? 'Chapter was already completed' : 'Chapter marked complete',
      alreadyCompleted,
      progress,
    });
  } catch (error) {
    console.error('Complete chapter error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

module.exports = { loadEnrolledCourse, getLearningCourse, getCourseProgress, completeChapter };
