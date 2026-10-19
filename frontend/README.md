# LearnQuiz - Online Learning & Quiz Platform

Learn. Practice. Improve.

The LearnQuiz frontend. It talks to the LearnQuiz backend API (Express + MongoDB), so the backend
must be running. See `../backend/README.md`.

## Tech

React 18, Vite, JavaScript, Tailwind CSS 3, React Router 6, Lucide React.

## Install and run

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Login

Authentication uses the backend API (`/api/auth/register` and `/api/auth/login`), so the
backend must be running. Create an account on the Register page, then log in.
Registration always creates a student account. The **Student / Teacher** switch on the login page must match your account; teachers log in with an account created by the backend's `npm run seed:teacher`. Students go to `/student`, teachers to `/teacher`, and each role is redirected away from the other's pages (the backend enforces this too).

Set the API address in `frontend/.env` if it is not `http://localhost:5000/api`
(see `.env.example`).

The Home, Courses, and Course Details pages load courses from the API (run `npm run seed:courses` in the backend first). Enrollment is real (stored in MongoDB, login required). Learning content, chapter progress, quizzes, quiz results and quiz history are all real too (stored in MongoDB per student; run `npm run seed:quizzes` in the backend). Quiz marking happens on the server and correct answers are never sent to the browser.

## Routes

| Route | Page |
| --- | --- |
| `/` | Home |
| `/courses` | Courses |
| `/courses/:id` | Course Details |
| `/login`, `/register` | Authentication |
| `/student` | Student Dashboard |
| `/student/learning?course=<id>` | Learning |
| `/student/quiz/:courseId` | Quiz |
| `/student/result?attempt=<id>` | Quiz Result |
| `/student/quizzes` | Quiz History |
| `/student/profile` | Profile |
| `/teacher` | Teacher dashboard (own courses, enrollment counts, recent enrollments) |
| `/teacher/courses` | Manage courses (view, edit, publish / unpublish) |
| `/teacher/courses/new` | Create a course |
| `/teacher/courses/:courseId` | One of your courses (drafts included) |
| `/teacher/courses/:courseId/edit` | Edit a course |

`/student/*` routes need a signed-in student and `/teacher` needs a signed-in teacher; otherwise you are sent to `/login` (or to your own dashboard).

## Project structure

```
frontend/
  src/
    components/   Reusable UI (CourseCard, QuizRunner, ChapterSidebar, ...)
    context/      AuthContext
    data/         Old mock course data (no longer used by any page)
    layouts/      MainLayout, StudentLayout
    pages/        One file per route
    services/     API access (auth, courses, enrollment, learning, quizzes)
    utils/        Formatting helpers
    App.jsx       Route table
    main.jsx      App entry
    index.css     Tailwind + shared component classes
```

## Moving to a real backend later

All data access goes through `src/services/`. Replace the localStorage logic in those files
with API calls and the pages and components should need little or no change.
