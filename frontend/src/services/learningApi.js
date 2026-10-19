// Learning content and chapter progress (MongoDB). All calls need the logged-in student's token.

import { apiRequest } from './api';
import { getToken } from './authService';
import { normalizeCourse } from './courseApi';

const encode = encodeURIComponent;

// The course with every chapter's content, plus this student's progress:
//   progress = { completedChapterIds, completedCount, totalChapters, percent, completed }
// Fails with status 403 if the student is not enrolled and 404 if the course does not exist.
export async function fetchLearningCourse(courseId) {
  const data = await apiRequest(`/learning/${encode(courseId)}`, { token: getToken() });
  return { course: normalizeCourse(data.course), progress: data.progress };
}

// Just the progress object (used to unlock the quiz).
export async function fetchCourseProgress(courseId) {
  const data = await apiRequest(`/learning/${encode(courseId)}/progress`, { token: getToken() });
  return data.progress;
}

// Saves a chapter as complete and returns the updated progress object.
export async function completeChapter(courseId, chapterId) {
  const data = await apiRequest(
    `/learning/${encode(courseId)}/chapters/${encode(chapterId)}/complete`,
    { method: 'POST', token: getToken() }
  );
  return data.progress;
}
