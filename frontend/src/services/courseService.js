// OLD mock course data. No page uses it any more: courses, chapters, progress and quizzes all
// come from the API now (see courseApi.js, learningApi.js, quizApi.js).

import { courses } from '../data/courses';

export const getCourses = () => courses;

export const getCourseById = (id) => courses.find((course) => course.id === id) ?? null;

// For now every course is "popular". Later this can come from enrollment counts.
export const getPopularCourses = () => courses.slice(0, 4);

