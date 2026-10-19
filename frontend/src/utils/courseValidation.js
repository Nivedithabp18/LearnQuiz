// Quick checks in the browser so teachers get instant feedback. They mirror the server's rules,
// and the server checks everything again (these are a convenience, not the security).

export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
export const CATEGORY_SUGGESTIONS = ['Databases', 'Web Development', 'Programming', 'Computer Science'];

export const LIMITS = {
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

// mode 'create': instructor may be left blank (the server uses the teacher's name).
// mode 'edit':   instructor must be filled in.
// Returns an object of field -> message. Empty means the form is valid.
export function validateCourseForm(values, mode = 'create') {
  const errors = {};

  const checkText = (field, { required = true, multiline = false } = {}) => {
    const raw = typeof values[field] === 'string' ? values[field] : '';
    const text = multiline ? raw.trim() : raw.replace(/\s+/g, ' ').trim();
    const [min, max] = LIMITS[field];

    if (text === '') {
      if (required) errors[field] = `${LABELS[field]} is required`;
    } else if (text.length < min) {
      errors[field] = `${LABELS[field]} must be at least ${min} characters`;
    } else if (text.length > max) {
      errors[field] = `${LABELS[field]} must be at most ${max} characters`;
    }
  };

  checkText('title');
  checkText('description', { multiline: true });
  checkText('category');
  checkText('instructor', { required: mode === 'edit' });

  if (!DIFFICULTIES.includes(values.difficulty)) {
    errors.difficulty = `Difficulty must be one of: ${DIFFICULTIES.join(', ')}`;
  }

  return errors;
}
