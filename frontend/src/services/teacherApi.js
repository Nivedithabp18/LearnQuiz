// Teacher dashboard data (MongoDB). Needs a logged-in TEACHER's token: the server returns only
// the courses and enrollments that belong to that teacher.

import { apiRequest } from './api';
import { getToken } from './authService';

// { stats: { totalCourses, totalEnrollments, totalStudents }, recentEnrollments: [...] }
export async function fetchTeacherStats() {
  return apiRequest('/teacher/stats', { token: getToken() });
}

// The teacher's own courses, each with chapterCount and enrollmentCount.
export async function fetchTeacherCourses() {
  const data = await apiRequest('/teacher/courses', { token: getToken() });
  return data.courses;
}

// ---------------------------------------------------------------------------
// Course management. The server decides who owns a course (the logged-in teacher) and checks
// ownership on every call. These functions only ever send the whitelisted fields below, so an
// owner id can never be sent from here.
// ---------------------------------------------------------------------------

const CREATE_FIELDS = ['title', 'description', 'category', 'difficulty', 'instructor', 'status'];
const EDIT_FIELDS = ['title', 'description', 'category', 'difficulty', 'instructor'];

const pick = (values, keys) =>
  Object.fromEntries(keys.filter((key) => values[key] !== undefined).map((key) => [key, values[key]]));

const encode = encodeURIComponent;

// One of the teacher's own courses with full details (404 if it is not theirs).
export async function fetchTeacherCourse(courseId) {
  const data = await apiRequest(`/teacher/courses/${encode(courseId)}`, { token: getToken() });
  return data.course;
}

// Creates a course owned by the logged-in teacher. status: 'draft' (default) or 'published'.
// Validation problems come back as error.status 400 with error.data.errors = { field: message }.
export async function createTeacherCourse(values) {
  const data = await apiRequest('/teacher/courses', {
    method: 'POST',
    token: getToken(),
    body: pick(values, CREATE_FIELDS),
  });
  return data.course;
}

// Edits title, description, category, difficulty and instructor name of one of the teacher's courses.
export async function updateTeacherCourse(courseId, values) {
  const data = await apiRequest(`/teacher/courses/${encode(courseId)}`, {
    method: 'PATCH',
    token: getToken(),
    body: pick(values, EDIT_FIELDS),
  });
  return data.course;
}

// Publish ('published') or unpublish ('draft') a course.
export async function setTeacherCourseStatus(courseId, status) {
  const data = await apiRequest(`/teacher/courses/${encode(courseId)}/status`, {
    method: 'PATCH',
    token: getToken(),
    body: { status },
  });
  return data.course;
}
