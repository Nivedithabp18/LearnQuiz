const Course = require('../models/Course');

// A MongoDB id is exactly 24 hex characters. Anything else is treated as a slug.
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

// What a valid course id or slug looks like (letters, numbers, dashes). Used to reject junk early.
const COURSE_REF_PATTERN = /^[a-z0-9][a-z0-9-]{0,99}$/i;

const isValidCourseRef = (ref) => typeof ref === 'string' && COURSE_REF_PATTERN.test(ref);

// Finds a course by its MongoDB id or its slug. Returns null when there is no match.
const findCourseByIdOrSlug = (ref) =>
  OBJECT_ID_PATTERN.test(ref) ? Course.findById(ref) : Course.findOne({ slug: ref.toLowerCase() });

const shapeChapter = (chapter, full) => {
  const base = { id: chapter._id, title: chapter.title, summary: chapter.summary };
  if (!full) return base;
  return { ...base, body: chapter.body, points: chapter.points, code: chapter.code };
};

// Turns a database document into the JSON we send to the client.
// The list view skips the long lesson text; the detail view includes everything.
const shapeCourse = (course, { full = false } = {}) => ({
  id: course._id,
  slug: course.slug,
  title: course.title,
  description: course.description,
  category: course.category,
  difficulty: course.difficulty,
  instructor: course.instructor,
  chapters: course.chapters.map((chapter) => shapeChapter(chapter, full)),
  createdAt: course.createdAt,
});

// A course with no status (made before the field existed) counts as published.
const statusOf = (course) => (course.status === 'draft' ? 'draft' : 'published');

module.exports = {
  OBJECT_ID_PATTERN,
  isValidCourseRef,
  findCourseByIdOrSlug,
  shapeCourse,
  statusOf,
};
