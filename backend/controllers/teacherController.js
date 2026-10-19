const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { safeUser } = require('../utils/userHelpers');
const { statusOf } = require('../utils/courseHelpers');

// GET /api/teacher/dashboard
// Teacher-only. Kept as it was in Stage 8.1.
const getDashboard = (req, res) => {
  res.json({ message: 'Teacher area', teacher: safeUser(req.user) });
};

const serverError = (res, label, error) => {
  console.error(`${label}:`, error.message);
  res.status(500).json({ message: 'Server error. Please try again.' });
};

// The courses owned by the logged-in teacher. EVERY teacher query starts from this filter, so a
// teacher can never see another teacher's courses, enrollments or students.
const findOwnedCourses = (teacherId) =>
  Course.find({ instructorId: teacherId }).sort({ createdAt: 1, _id: 1 });

// How many enrollments each course has: one row per enrollment record. The database allows only
// one enrollment per student per course (unique index), so nothing is counted twice.
// Returns a Map of courseId (string) -> count.
const countEnrollmentsByCourse = async (courseIds) => {
  if (courseIds.length === 0) return new Map();
  const rows = await Enrollment.aggregate([
    { $match: { courseId: { $in: courseIds } } },
    { $group: { _id: '$courseId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
};

// GET /api/teacher/courses
// The teacher's own courses with how many students are enrolled in each.
const getMyCourses = async (req, res) => {
  try {
    const courses = await findOwnedCourses(req.user._id);
    const counts = await countEnrollmentsByCourse(courses.map((course) => course._id));

    res.json({
      count: courses.length,
      courses: courses.map((course) => ({
        id: course._id,
        slug: course.slug,
        title: course.title,
        category: course.category,
        difficulty: course.difficulty,
        status: statusOf(course),
        chapterCount: course.chapters.length,
        enrollmentCount: counts.get(String(course._id)) || 0,
        createdAt: course.createdAt,
      })),
    });
  } catch (error) {
    serverError(res, 'Teacher courses error', error);
  }
};

const RECENT_LIMIT = 10;

// GET /api/teacher/stats
//   totalCourses      courses owned by this teacher
//   publishedCourses / draftCourses   how many of them are published or drafts (no status = published)
//   totalEnrollments  enrollment records across those courses (one per student per course)
//   totalStudents     distinct students enrolled in at least one of those courses
//                     (a student in two of the courses counts once here, twice in enrollments)
//   recentEnrollments the latest enrollments in those courses (the student's name and the course
//                     only: no email, no password)
const getStats = async (req, res) => {
  try {
    const courses = await findOwnedCourses(req.user._id);
    const courseIds = courses.map((course) => course._id);

    // A teacher with no courses gets zeros and empty lists.
    if (courseIds.length === 0) {
      return res.json({
        stats: {
          totalCourses: 0,
          publishedCourses: 0,
          draftCourses: 0,
          totalEnrollments: 0,
          totalStudents: 0,
        },
        recentEnrollments: [],
      });
    }

    const counts = await countEnrollmentsByCourse(courseIds);
    const totalEnrollments = [...counts.values()].reduce((sum, count) => sum + count, 0);
    const studentIds = await Enrollment.distinct('userId', { courseId: { $in: courseIds } });

    const recent = await Enrollment.find({ courseId: { $in: courseIds } })
      .sort({ enrolledAt: -1 })
      .limit(RECENT_LIMIT)
      .populate('userId', 'name')
      .populate('courseId', 'title slug');

    res.json({
      stats: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((course) => statusOf(course) === 'published').length,
        draftCourses: courses.filter((course) => statusOf(course) === 'draft').length,
        totalEnrollments,
        totalStudents: studentIds.length,
      },
      recentEnrollments: recent.map((enrollment) => ({
        id: enrollment._id,
        studentName: enrollment.userId ? enrollment.userId.name : 'Unknown student',
        courseTitle: enrollment.courseId ? enrollment.courseId.title : 'Unknown course',
        courseSlug: enrollment.courseId ? enrollment.courseId.slug : null,
        enrolledAt: enrollment.enrolledAt,
      })),
    });
  } catch (error) {
    serverError(res, 'Teacher stats error', error);
  }
};

module.exports = { getDashboard, getStats, getMyCourses };
