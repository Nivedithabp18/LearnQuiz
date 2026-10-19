const mongoose = require('mongoose');

// Each chapter lives inside the course document.
const chapterSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  summary: { type: String, default: '', trim: true },
  // Lesson text, one string per paragraph.
  body: { type: [String], default: [] },
  // Short "key points" shown under the lesson.
  points: { type: [String], default: [] },
  // Optional code example.
  code: { type: String, default: '' },
});

const courseSchema = new mongoose.Schema({
  // Short URL-friendly name, e.g. "python-programming". Used in links like /courses/python-programming.
  slug: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Beginner',
  },
  // Display name shown to students (unchanged).
  instructor: {
    type: String,
    required: [true, 'Instructor is required'],
    trim: true,
  },
  // The teacher account that owns this course. Teacher pages and APIs only ever show a teacher
  // the courses where this matches their own id. Not required yet, so courses that existed before
  // ownership was added keep working until `npm run migrate:course-owner` assigns them.
  instructorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  // 'published' courses are visible to students. 'draft' courses are hidden from public browsing and
  // cannot be newly enrolled in. Courses created before this field existed have none, and a missing
  // status always counts as published, so nothing changes for existing courses or students.
  status: {
    type: String,
    enum: ['published', 'draft'],
    default: 'published',
  },
  chapters: [chapterSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Fast lookup of a teacher's own courses.
courseSchema.index({ instructorId: 1 });

module.exports = mongoose.model('Course', courseSchema);
