const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { EMAIL_PATTERN } = require('./validators');

const PLACEHOLDER_PASSWORDS = ['change_me_before_running', 'your_password', 'password', ''];

// Reads and checks the teacher details from environment variables.
// Returns { error } or { name, email, password }. Never logs or returns the password in an error.
const readTeacherEnv = (env) => {
  const email = (env.TEACHER_EMAIL || '').trim().toLowerCase();
  const password = env.TEACHER_PASSWORD || '';
  const name = (env.TEACHER_NAME || '').trim() || 'Teacher';

  if (!email || !password) {
    return { error: 'Set TEACHER_EMAIL and TEACHER_PASSWORD in your .env file first.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { error: 'TEACHER_EMAIL is not a valid email address.' };
  }
  if (PLACEHOLDER_PASSWORDS.includes(password.toLowerCase())) {
    return { error: 'TEACHER_PASSWORD is still the placeholder. Choose your own password.' };
  }
  if (password.length < 8) {
    return { error: 'TEACHER_PASSWORD must be at least 8 characters.' };
  }

  return { name, email, password };
};

// Creates the teacher account if it does not exist. Safe to run any number of times:
//   created  - a new teacher account was made (password hashed with bcrypt)
//   exists   - a teacher with this email already exists; NOTHING is changed (password kept)
//   conflict - this email belongs to a student account; NOTHING is changed (no silent promotion)
const ensureTeacher = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });

  if (existing) {
    return { status: existing.role === 'teacher' ? 'exists' : 'conflict' };
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role: 'teacher' });
    return { status: 'created' };
  } catch (error) {
    // Two runs at the same moment: the unique email index stops the second one.
    if (error.code === 11000) return { status: 'exists' };
    throw error;
  }
};

module.exports = { readTeacherEnv, ensureTeacher };
