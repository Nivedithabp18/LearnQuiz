const mongoose = require('mongoose');

// One multiple-choice question inside a quiz.
const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true, trim: true },
  options: {
    type: [String],
    validate: {
      validator: (value) => value.length === 4,
      message: 'Each question needs exactly 4 options',
    },
  },
  // Position (0 to 3) of the correct option. NEVER sent to students (see utils/quizHelpers.js).
  correctAnswer: { type: Number, required: true, min: 0, max: 3 },
});

const quizSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
  },
  // Time limit in minutes.
  duration: {
    type: Number,
    default: 5,
    min: 1,
  },
  // Percentage needed to pass. The server uses this value, never one sent by the browser.
  passMark: {
    type: Number,
    default: 50,
    min: 1,
    max: 100,
  },
  questions: [questionSchema],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
});

// One quiz per course for now (the app opens a course's quiz at /student/quiz/:courseSlug).
quizSchema.index({ courseId: 1 }, { unique: true });

module.exports = mongoose.model('Quiz', quizSchema);
