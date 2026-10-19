// Courses from the backend (MongoDB).

import { apiRequest } from './api';

// The student pages (learning, quiz, dashboard) still use mock data keyed by the course slug,
// so the slug is used as the course id in links. This keeps those pages working until they
// are connected to the database in later stages.
export const normalizeCourse = (course) => ({
  ...course,
  dbId: course.id,
  id: course.slug || course.id,
  chapters: course.chapters ?? [],
});

export async function fetchCourses() {
  const data = await apiRequest('/courses');
  return data.courses.map(normalizeCourse);
}

export async function fetchCourseById(id) {
  const data = await apiRequest(`/courses/${encodeURIComponent(id)}`);
  return normalizeCourse(data.course);
}
