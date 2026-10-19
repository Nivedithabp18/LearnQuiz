// Checks the course details a teacher sends. Only whitelisted fields are ever returned, so extra
// fields in a request (instructorId, slug, chapters, _id ...) can never reach the database.
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const STATUSES = ['draft', 'published'];

const LIMITS = {
  title: [3, 120],
  description: [10, 2000],
  category: [2, 60],
  instructor: [2, 100],
};
const LABELS = {
  title: 'Title',
  description: 'Description',
  category: 'Category',
  instructor: 'Instructor name',
};

// Control characters are never valid. Descriptions may contain line breaks and tabs.
const CONTROL_ANY = /[\u0000-\u001F\u007F]/;
const CONTROL_EXCEPT_NEWLINES = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// mode 'create': title, description and category are required; difficulty defaults to Beginner,
//                status to draft, instructor to `defaultInstructor` (the teacher's name).
// mode 'update': only the fields that were sent are checked and returned. Status is never part of an edit.
// Returns { errors, values }. `errors` is an object of field -> message (empty when everything is fine).
const validateCourseInput = (body, { mode, defaultInstructor = '' }) => {
  const errors = {};
  const values = {};

  if (!isPlainObject(body)) {
    return { errors: { _form: 'Send the course details as a JSON object' }, values };
  }

  const checkText = (field, { multiline = false } = {}) => {
    const sent = body[field] !== undefined && body[field] !== null;
    if (!sent) {
      return false;
    }
    if (typeof body[field] !== 'string') {
      errors[field] = `${LABELS[field]} must be text`;
      return true;
    }
    // One-line fields: collapse repeated spaces. The description keeps its line breaks.
    const text = multiline ? body[field].trim() : body[field].replace(/\s+/g, ' ').trim();
    const [min, max] = LIMITS[field];

    if (text === '') {
      if (field === 'instructor' && mode === 'create') return false; // blank = use the default
      errors[field] = `${LABELS[field]} is required`;
    } else if ((multiline ? CONTROL_EXCEPT_NEWLINES : CONTROL_ANY).test(text)) {
      errors[field] = `${LABELS[field]} contains characters that are not allowed`;
    } else if (text.length < min) {
      errors[field] = `${LABELS[field]} must be at least ${min} characters`;
    } else if (text.length > max) {
      errors[field] = `${LABELS[field]} must be at most ${max} characters`;
    } else {
      values[field] = text;
    }
    return true;
  };

  const sentTitle = checkText('title');
  const sentDescription = checkText('description', { multiline: true });
  const sentCategory = checkText('category');
  const sentInstructor = checkText('instructor');

  let sentDifficulty = false;
  if (body.difficulty !== undefined && body.difficulty !== null) {
    sentDifficulty = true;
    if (!DIFFICULTIES.includes(body.difficulty)) {
      errors.difficulty = `Difficulty must be one of: ${DIFFICULTIES.join(', ')}`;
    } else {
      values.difficulty = body.difficulty;
    }
  }

  if (mode === 'create') {
    if (!sentTitle) errors.title = 'Title is required';
    if (!sentDescription) errors.description = 'Description is required';
    if (!sentCategory) errors.category = 'Category is required';
    if (!sentDifficulty) values.difficulty = 'Beginner';
    if (!sentInstructor && !errors.instructor) values.instructor = defaultInstructor || 'Instructor';

    if (body.status === undefined || body.status === null) {
      values.status = 'draft';
    } else if (!STATUSES.includes(body.status)) {
      errors.status = `Status must be one of: ${STATUSES.join(', ')}`;
    } else {
      values.status = body.status;
    }
  } else if (Object.keys(values).length === 0 && Object.keys(errors).length === 0) {
    errors._form = 'No changes were sent';
  }

  return { errors, values };
};

// Used by the publish / unpublish endpoint.
const validateStatus = (body) => {
  const status = isPlainObject(body) ? body.status : undefined;
  if (!STATUSES.includes(status)) {
    return { errors: { status: `Status must be one of: ${STATUSES.join(', ')}` } };
  }
  return { errors: {}, status };
};

module.exports = { DIFFICULTIES, STATUSES, validateCourseInput, validateStatus };
