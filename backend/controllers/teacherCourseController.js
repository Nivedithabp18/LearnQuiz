const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { OBJECT_ID_PATTERN, isValidCourseRef, statusOf } = require('../utils/courseHelpers');
const { validateCourseInput, validateStatus } = require('../utils/courseInput');
const { slugify } = require('../utils/slug');

// ---------------------------------------------------------------------------
// Teacher course management: create, view, edit, publish / unpublish.
//
// Ownership rules (the server is the only security boundary):
//   - the owner (`instructorId`) is ALWAYS the logged-in teacher (req.user), never taken from the request
//   - every read and every write includes `instructorId: <logged-in teacher>` in its database filter,
//     so a teacher can only ever touch their own courses
//   - a course that does not exist and a course owned by someone else both answer 404,
//     so another teacher's courses cannot even be detected
//   - edits only write whitelisted fields; slug, chapters, _id, instructorId and status cannot be changed by an edit
// ---------------------------------------------------------------------------

const serverError = (res, label, error) => {
  console.error(`${label}:`, error.message);
  res.status(500).json({ message: 'Server error. Please try again.' });
};

const invalid = (res, errors, message = 'Please fix the problems below') =>
  res.status(400).json({ message: errors._form || message, errors });

// What a teacher sees about one of their own courses (no owner id, no lesson text).
const shapeOwnedCourse = (course, enrollmentCount) => ({
  id: course._id,
  slug: course.slug,
  title: course.title,
  description: course.description,
  category: course.category,
  difficulty: course.difficulty,
  instructor: course.instructor,
  status: statusOf(course),
  chapterCount: course.chapters.length,
  chapters: course.chapters.map((chapter) => ({
    id: chapter._id,
    title: chapter.title,
    summary: chapter.summary,
  })),
  enrollmentCount,
  createdAt: course.createdAt,
});

// Database filter that matches a course by id or slug AND by owner.
const ownedFilter = (ref, teacherId) =>
  OBJECT_ID_PATTERN.test(ref)
    ? { _id: ref, instructorId: teacherId }
    : { slug: ref.toLowerCase(), instructorId: teacherId };

// Reads the course id/slug from the URL. Sends the 400 itself and returns null when it is malformed.
const readRef = (req, res) => {
  const { courseId } = req.params;
  if (!isValidCourseRef(courseId)) {
    res.status(400).json({ message: 'Invalid course id' });
    return null;
  }
  return courseId;
};

const titleTaken = async (teacherId, title, exceptId = null) => {
  const mine = await Course.find({ instructorId: teacherId });
  return mine.some(
    (course) =>
      String(course._id) !== String(exceptId) && course.title.toLowerCase() === title.toLowerCase()
  );
};

const TITLE_TAKEN = {
  message: 'You already have a course with this title',
  errors: { title: 'You already have a course with this title' },
};

// First slug not used by any course: "python-basics", "python-basics-2", "python-basics-3" ...
const nextFreeSlug = async (base) => {
  let candidate = base;
  for (let n = 2; n < 200; n += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (!(await Course.findOne({ slug: candidate }))) return candidate;
    candidate = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
};

// POST /api/teacher/courses
const createCourse = async (req, res) => {
  try {
    const { errors, values } = validateCourseInput(req.body, {
      mode: 'create',
      defaultInstructor: req.user.name,
    });
    if (Object.keys(errors).length > 0) return invalid(res, errors);

    if (await titleTaken(req.user._id, values.title)) return res.status(409).json(TITLE_TAKEN);

    const base = slugify(values.title);
    // The unique slug index is the final guard: if two requests pick the same slug at once, retry.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      // eslint-disable-next-line no-await-in-loop
      const slug = await nextFreeSlug(base);
      try {
        // eslint-disable-next-line no-await-in-loop
        const course = await Course.create({
          ...values,
          slug,
          instructorId: req.user._id, // from the login token, never from the request body
          chapters: [],
        });
        return res.status(201).json({ message: 'Course created', course: shapeOwnedCourse(course, 0) });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    return res.status(409).json({ message: 'Could not create a unique link for this title. Try a different title.' });
  } catch (error) {
    return serverError(res, 'Create course error', error);
  }
};

// GET /api/teacher/courses/:courseId   (slug or id)
const getOwnedCourse = async (req, res) => {
  try {
    const ref = readRef(req, res);
    if (!ref) return;

    const course = await Course.findOne(ownedFilter(ref, req.user._id));
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const enrollmentCount = await Enrollment.countDocuments({ courseId: course._id });
    res.json({ course: shapeOwnedCourse(course, enrollmentCount) });
  } catch (error) {
    serverError(res, 'Get owned course error', error);
  }
};

// PATCH /api/teacher/courses/:courseId
// Body: any of { title, description, category, difficulty, instructor }. Nothing else is applied.
const updateCourse = async (req, res) => {
  try {
    const ref = readRef(req, res);
    if (!ref) return;

    const { errors, values } = validateCourseInput(req.body, { mode: 'update' });
    if (Object.keys(errors).length > 0) return invalid(res, errors);

    const existing = await Course.findOne(ownedFilter(ref, req.user._id));
    if (!existing) return res.status(404).json({ message: 'Course not found' });

    if (values.title && (await titleTaken(req.user._id, values.title, existing._id))) {
      return res.status(409).json(TITLE_TAKEN);
    }

    // Updates the same document in place ($set of the whitelisted fields only). The owner is part of
    // the filter again, so even a course that changed owner a moment ago cannot be edited.
    const course = await Course.findOneAndUpdate(
      { _id: existing._id, instructorId: req.user._id },
      { $set: values },
      { new: true, runValidators: true }
    );
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const enrollmentCount = await Enrollment.countDocuments({ courseId: course._id });
    res.json({ message: 'Course updated', course: shapeOwnedCourse(course, enrollmentCount) });
  } catch (error) {
    serverError(res, 'Update course error', error);
  }
};

// PATCH /api/teacher/courses/:courseId/status      Body: { status: "draft" | "published" }
// Publish / unpublish. Repeating it is harmless.
const setCourseStatus = async (req, res) => {
  try {
    const ref = readRef(req, res);
    if (!ref) return;

    const { errors, status } = validateStatus(req.body);
    if (Object.keys(errors).length > 0) return invalid(res, errors);

    const course = await Course.findOneAndUpdate(
      ownedFilter(ref, req.user._id),
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const enrollmentCount = await Enrollment.countDocuments({ courseId: course._id });
    res.json({
      message: status === 'published' ? 'Course published' : 'Course moved to drafts',
      course: shapeOwnedCourse(course, enrollmentCount),
    });
  } catch (error) {
    serverError(res, 'Set course status error', error);
  }
};

module.exports = { createCourse, getOwnedCourse, updateCourse, setCourseStatus };
