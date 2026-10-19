// Allows a request only if the logged-in user has one of the given roles.
// Use it AFTER `protect`, which loads the user from the database:
//   router.use(protect, requireRole('teacher'));
//
//   401 = nobody is logged in      403 = logged in, but the wrong role
//
// The role always comes from the database record (not from the browser or the token),
// so it cannot be changed by editing a request or the page's saved state.
const requireRole =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized. Please log in.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to access this resource' });
    }
    next();
  };

module.exports = { requireRole };
