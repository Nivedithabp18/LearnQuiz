import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import {
  createTeacherCourse,
  fetchTeacherCourse,
  updateTeacherCourse,
} from '../services/teacherApi';
import {
  CATEGORY_SUGGESTIONS,
  DIFFICULTIES,
  LIMITS,
  validateCourseForm,
} from '../utils/courseValidation';

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

// Create (no course in the URL) and edit (/teacher/courses/:courseId/edit) share this form.
function CourseForm({ mode, courseId, initial }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = mode === 'edit';
  const set = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const found = validateCourseForm(values, mode);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await updateTeacherCourse(courseId, values);
        navigate(`/teacher/courses/${courseId}`, { state: { message: 'Course updated.' } });
      } else {
        const course = await createTeacherCourse(values);
        navigate('/teacher/courses', {
          state: {
            message:
              course.status === 'published'
                ? `"${course.title}" was created and published.`
                : `"${course.title}" was created as a draft.`,
          },
        });
      }
    } catch (error) {
      // 400 / 409 from the server include a message per field.
      const fieldErrors = error.data?.errors;
      if (fieldErrors && Object.keys(fieldErrors).some((key) => key !== '_form')) {
        setErrors(fieldErrors);
      }
      setFormError(error.message);
      setSaving(false);
    }
  };

  const inputClass = (field) => `input ${errors[field] ? 'border-rose-400' : ''}`;
  const described = (field) => (errors[field] ? `${field}-error` : undefined);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={isEdit ? `/teacher/courses/${courseId}` : '/teacher/courses'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {isEdit ? 'Back to course' : 'Manage courses'}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
          {isEdit ? 'Edit Course' : 'Create Course'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card space-y-5 p-6 sm:p-8">
        <Field id="title" label="Title" error={errors.title}>
          <input
            id="title"
            type="text"
            className={inputClass('title')}
            value={values.title}
            onChange={set('title')}
            maxLength={LIMITS.title[1]}
            placeholder="e.g. Introduction to Algorithms"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={described('title')}
          />
        </Field>

        <Field
          id="description"
          label="Description"
          error={errors.description}
          hint={`${values.description.trim().length} / ${LIMITS.description[1]} characters`}
        >
          <textarea
            id="description"
            rows={5}
            className={inputClass('description')}
            value={values.description}
            onChange={set('description')}
            maxLength={LIMITS.description[1]}
            placeholder="What will students learn?"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={described('description')}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="category" label="Category" error={errors.category}>
            <input
              id="category"
              type="text"
              list="category-suggestions"
              className={inputClass('category')}
              value={values.category}
              onChange={set('category')}
              maxLength={LIMITS.category[1]}
              placeholder="e.g. Programming"
              aria-invalid={Boolean(errors.category)}
              aria-describedby={described('category')}
            />
            <datalist id="category-suggestions">
              {CATEGORY_SUGGESTIONS.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>

          <Field id="difficulty" label="Difficulty" error={errors.difficulty}>
            <select
              id="difficulty"
              className={inputClass('difficulty')}
              value={values.difficulty}
              onChange={set('difficulty')}
            >
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          id="instructor"
          label="Instructor name"
          error={errors.instructor}
          hint="Shown to students on the course page."
        >
          <input
            id="instructor"
            type="text"
            className={inputClass('instructor')}
            value={values.instructor}
            onChange={set('instructor')}
            maxLength={LIMITS.instructor[1]}
            aria-invalid={Boolean(errors.instructor)}
            aria-describedby={described('instructor')}
          />
        </Field>

        {!isEdit && (
          <Field
            id="status"
            label="Visibility"
            error={errors.status}
            hint="Drafts are only visible to you. You can publish or unpublish at any time."
          >
            <select id="status" className="input" value={values.status} onChange={set('status')}>
              <option value="draft">Save as draft</option>
              <option value="published">Publish now</option>
            </select>
          </Field>
        )}

        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Chapters and quizzes cannot be added here yet. They are coming in a later stage.
        </p>

        {formError && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to={isEdit ? `/teacher/courses/${courseId}` : '/teacher/courses'}
            className="btn-secondary"
          >
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Course'}
          </button>
        </div>
      </form>
    </div>
  );
}

function EditCourse({ courseId }) {
  const { data: course, loading, error, status, reload } = useApiData(
    () => fetchTeacherCourse(courseId),
    [courseId]
  );

  if (loading) return <LoadingState label="Loading course..." />;

  if (status === 404 || status === 400) {
    return (
      <EmptyState
        title="Course not found"
        message="This course does not exist, or it does not belong to your account."
        action={
          <Link to="/teacher/courses" className="btn-primary">
            Manage Courses
          </Link>
        }
      />
    );
  }

  if (error) return <ErrorState title="Could not load this course" message={error} onRetry={reload} />;

  return (
    <CourseForm
      mode="edit"
      courseId={course.id}
      initial={{
        title: course.title,
        description: course.description,
        category: course.category,
        difficulty: course.difficulty,
        instructor: course.instructor,
        status: course.status,
      }}
    />
  );
}

export default function TeacherCourseForm() {
  const { courseId } = useParams();
  const { user } = useAuth();

  if (courseId) return <EditCourse courseId={courseId} />;

  return (
    <CourseForm
      mode="create"
      initial={{
        title: '',
        description: '',
        category: '',
        difficulty: 'Beginner',
        instructor: user.name,
        status: 'draft',
      }}
    />
  );
}
