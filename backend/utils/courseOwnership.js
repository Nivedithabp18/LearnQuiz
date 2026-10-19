const User = require('../models/User');
const Course = require('../models/Course');
const { EMAIL_PATTERN } = require('./validators');

// Gives every course that has NO owner yet to the teacher with this email.
//
// Safe to run repeatedly:
//   - only courses without an owner are touched, so running it again changes nothing
//   - a course that already belongs to ANY teacher (this one or another) is never reassigned
//   - only the `instructorId` field is written (one updateMany with $set). Course ids, slugs,
//     chapters, enrollments, progress, quizzes and attempts are never modified, and nothing is
//     deleted or recreated.
//
// Returns { status, ... }:
//   invalid_email | no_teacher | not_teacher  - nothing changed
//   dry_run  - shows what would change, nothing changed
//   assigned - done (assigned may be 0 on a repeat run)
// `ownedByOthersList` names the courses that belong to a different teacher. They are reported, never changed.
const assignUnownedCourses = async (rawEmail, { dryRun = false } = {}) => {
  const email = (rawEmail || '').trim().toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email)) return { status: 'invalid_email' };

  const teacher = await User.findOne({ email });
  if (!teacher) return { status: 'no_teacher', email };
  if (teacher.role !== 'teacher') return { status: 'not_teacher', email };

  // `null` matches both "field missing" (older courses) and "field set to null".
  const unownedCourses = await Course.find({ instructorId: null }).select('slug title');
  const alreadyMine = await Course.countDocuments({ instructorId: teacher._id });
  const total = await Course.countDocuments({});
  // Not missing/null and not this teacher: they belong to someone else.
  const othersCourses = await Course.find({ instructorId: { $nin: [null, teacher._id] } }).select(
    'slug title instructorId'
  );

  const unowned = unownedCourses.length;
  const summary = {
    email,
    total,
    unowned,
    unownedSlugs: unownedCourses.map((course) => course.slug),
    alreadyMine,
    ownedByOthers: othersCourses.length,
    ownedByOthersList: othersCourses.map((course) => ({
      slug: course.slug,
      title: course.title,
      ownerId: String(course.instructorId),
    })),
  };
  if (dryRun) return { status: 'dry_run', ...summary };

  if (unowned > 0) {
    await Course.updateMany({ instructorId: null }, { $set: { instructorId: teacher._id } });
  }
  return { status: 'assigned', ...summary, assigned: unowned };
};

module.exports = { assignUnownedCourses };
