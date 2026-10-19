const mongoose = require('mongoose');

// What the student picked for one question. Correct answers are not stored here.
const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // Index (0 to 3) of the chosen option, or null if the question was left blank.
    selectedOption: { type: Number, min: 0, max: 3, default: null },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  // Copy of the quiz title at the time, so history still reads well if the quiz is renamed.
  quizTitle: { type: String, default: '' },
  answers: {
    type: [answerSchema],
    default: [],
  },
  // Everything below is worked out by the server.
  totalQuestions: { type: Number, required: true },
  correctAnswers: { type: Number, required: true },
  incorrectAnswers: { type: Number, required: true },
  // Number of correct answers.
  score: {
    type: Number,
    default: 0,
  },
  percentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  passed: { type: Boolean, required: true },
  // Pass mark that applied to this attempt.
  passMark: { type: Number, required: true },
  // Reported by the browser, for information only (it is not trusted for scoring).
  timeTakenSeconds: { type: Number, default: null },
  autoSubmitted: { type: Boolean, default: false },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
});

quizAttemptSchema.index({ userId: 1, submittedAt: -1 });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
