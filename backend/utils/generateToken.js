const jwt = require('jsonwebtoken');

// Creates a signed login token. The secret comes from .env, never from source code.
const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

module.exports = generateToken;
