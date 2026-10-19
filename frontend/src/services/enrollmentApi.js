// Enrollment endpoints (MongoDB). All of them need the logged-in student's token.

import { apiRequest } from './api';
import { getToken } from './authService';
import { normalizeCourse } from './courseApi';

// Enroll the logged-in student. `courseId` can be the course slug or id.
// Throws an error with status 409 if the student is already enrolled.
export async function enrollInCourse(courseId) {
  const data = await apiRequest(`/enrollment/${encodeURIComponent(courseId)}`, {
    method: 'POST',
    token: getToken(),
  });
  return data.enrollment;
}

// Every course the logged-in student is enrolled in, newest first.
export async function fetchMyEnrollments() {
  const data = await apiRequest('/enrollment/my', { token: getToken() });
  return data.enrollments.map((enrollment) => ({
    ...enrollment,
    course: normalizeCourse(enrollment.course),
  }));
}

// Resolves to { enrolled: boolean }.
export async function checkEnrollment(courseId) {
  return apiRequest(`/enrollment/check/${encodeURIComponent(courseId)}`, { token: getToken() });
}
