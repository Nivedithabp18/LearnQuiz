const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  // The chapters this student has finished: the _id of each chapter inside the Course document.
  // This is the source of truth for progress. Existing enrollments without this field read as [].
  completedChapters: {
    type: [mongoose.Schema.Types.ObjectId],
    default: [],
  },
  // Percentage of chapters finished (0 to 100). A saved copy of the value worked out from completedChapters.
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  // True when every chapter of the course is finished.
  completed: {
    type: Boolean,
    default: false,
  },
  enrolledAt: {
    type: Date,
    default: Date.now,
  },
});

// A student can enroll in a course only once.
enrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
