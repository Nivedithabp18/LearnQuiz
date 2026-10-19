const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects a route. Expects the header:  Authorization: Bearer <token>
// On success the logged-in user is available as req.user.
const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized. Please log in.' });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Load the user so deleted accounts can't keep using old tokens.
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Not authorized. User no longer exists.' });
    }

    req.user = user; // password is not selected, so it is not on this object
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized. Invalid or expired token.' });
    }
    console.error('Auth middleware error:', error.message);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

module.exports = { protect };
