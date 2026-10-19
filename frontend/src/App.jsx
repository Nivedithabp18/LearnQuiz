import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import StudentLayout from './layouts/StudentLayout';
import TeacherLayout from './layouts/TeacherLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

import Home from './pages/Home';
import Courses from './pages/Courses';
import CourseDetails from './pages/CourseDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import Learning from './pages/Learning';
import Quiz from './pages/Quiz';
import QuizResult from './pages/QuizResult';
import QuizHistory from './pages/QuizHistory';
import Profile from './pages/Profile';
import TeacherCourseDetails from './pages/TeacherCourseDetails';
import TeacherCourseForm from './pages/TeacherCourseForm';
import TeacherCourses from './pages/TeacherCourses';
import TeacherDashboard from './pages/TeacherDashboard';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/student"
            element={
              <ProtectedRoute role="student">
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="learning" element={<Learning />} />
            <Route path="quiz/:courseId" element={<Quiz />} />
            <Route path="result" element={<QuizResult />} />
            <Route path="quizzes" element={<QuizHistory />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          <Route
            path="/teacher"
            element={
              <ProtectedRoute role="teacher">
                <TeacherLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<TeacherDashboard />} />
            <Route path="courses" element={<TeacherCourses />} />
            <Route path="courses/new" element={<TeacherCourseForm />} />
            <Route path="courses/:courseId" element={<TeacherCourseDetails />} />
            <Route path="courses/:courseId/edit" element={<TeacherCourseForm />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
