// Role helpers. These only decide what the PAGES show. The real security check is on the
// server (the API refuses requests from the wrong role), so editing browser state gains nothing.

const KNOWN_ROLES = ['student', 'teacher'];

// Where each role lands after logging in.
export const homePathFor = (role) => (role === 'teacher' ? '/teacher' : '/student');

// Can this role open this path? Student pages are for students, teacher pages for teachers.
export const canVisit = (path, role) => {
  if (/^\/teacher(\/|\?|$)/.test(path)) return role === 'teacher';
  if (/^\/student(\/|\?|$)/.test(path)) return role === 'student';
  return true; // public pages
};

// Decides what a protected page should do:
//   login    - nobody (or an unknown role) is signed in: go to the login page
//   redirect - signed in as the wrong role: go to that role's own dashboard
//   allow    - show the page
export const accessDecision = (user, requiredRole) => {
  if (!user || !KNOWN_ROLES.includes(user.role)) return { type: 'login' };
  if (requiredRole && user.role !== requiredRole) {
    return { type: 'redirect', to: homePathFor(user.role) };
  }
  return { type: 'allow' };
};
