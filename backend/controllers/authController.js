const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { EMAIL_PATTERN } = require('../utils/validators');
const { safeUser } = require('../utils/userHelpers');

// POST /api/auth/register
const register = async (req, res) => {
  try {
    // A `role` in the request is deliberately ignored: public registration only creates students.
    // Teacher accounts are created with `npm run seed:teacher`.
    const { name, email, password } = req.body || {};

    // Validate input
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: 'Email is required' });
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Prevent duplicate accounts
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    // Hash the password, then save the user
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: 'student',
    });

    res.status(201).json({
      message: 'Registration successful',
      token: generateToken(user),
      user: safeUser(user),
    });
  } catch (error) {
    // 11000 = duplicate key (two requests with the same email at the same moment)
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    console.error('Register error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // The password is hidden by default, so ask for it explicitly here.
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

    // Same message for "no such user" and "wrong password" so attackers can't tell which emails exist.
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
    if (!user || !passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      token: generateToken(user),
      user: safeUser(user),
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/auth/me  (protected)
const getMe = (req, res) => {
  res.json({ user: safeUser(req.user) });
};

module.exports = { register, login, getMe };
