import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';
import { setTeacherCourseStatus } from '../services/teacherApi';

// Publish / Unpublish button for one of the teacher's courses.
//   course    { id, title, status, chapterCount }
//   onChanged called with the updated course after the server confirms
export default function CourseStatusAction({ course, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const willPublish = course.status !== 'published';
  const needsConfirm = !willPublish || course.chapterCount === 0;

  const apply = async () => {
    setConfirmOpen(false);
    setBusy(true);
    setError('');
    try {
      const updated = await setTeacherCourseStatus(course.id, willPublish ? 'published' : 'draft');
      onChanged(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleClick = () => {
    if (needsConfirm) setConfirmOpen(true);
    else apply();
  };

  const Icon = willPublish ? Eye : EyeOff;

  return (
    <div>
      <button type="button" className="btn-secondary btn-sm" onClick={handleClick} disabled={busy}>
        <Icon size={16} aria-hidden="true" />
        {busy ? 'Saving...' : willPublish ? 'Publish' : 'Unpublish'}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={willPublish ? 'Publish a course with no chapters?' : 'Unpublish this course?'}
        message={
          willPublish
            ? `"${course.title}" has no chapters yet. Students will be able to find and enroll in it, but there is nothing to learn yet.`
            : `"${course.title}" will disappear from the public course list and new students will not be able to enroll. Students who are already enrolled keep their access.`
        }
        confirmLabel={willPublish ? 'Publish anyway' : 'Unpublish'}
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
