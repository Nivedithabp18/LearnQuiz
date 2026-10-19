# LearnQuiz – Online Learning & Quiz Platform

LearnQuiz is a full-stack web application that provides an interactive online learning environment where students can enroll in courses, study chapter-wise content, track their learning progress, and take quizzes. It also includes a teacher module for creating, managing, and publishing courses.

The platform is built using React, Node.js, Express.js, and MongoDB, with JWT-based authentication and role-based access control.

## Project Overview

LearnQuiz aims to bring course management, learning progress tracking, and online assessments together in one platform.

Students can explore available courses, enroll in courses, complete chapters, and take quizzes after completing the required learning content. Teachers can manage their own courses through a dedicated dashboard.

**Project Type:** Full-Stack Web Application  
**Domain:** Online Learning and Assessment  
**Database:** MongoDB Atlas  
**Current Development Status:** Stage 8.3 completed

## Problem Statement

Traditional learning platforms may separate learning materials, progress tracking, and assessments across different systems. Students need a centralized platform to access course content, monitor their progress, and evaluate their understanding.

LearnQuiz addresses this need by providing a unified application with student-specific learning records, persistent course enrollment, chapter completion tracking, quiz assessments, and teacher-controlled course management.

## Objectives

- Develop a centralized online learning and quiz platform.
- Implement secure student registration and login.
- Provide course browsing and enrollment functionality.
- Store student enrollment and chapter progress in MongoDB.
- Conduct quizzes with server-side evaluation and persistent attempt history.
- Implement role-based access for students and teachers.
- Allow teachers to create, edit, publish, and unpublish their own courses.
- Maintain data separation between users and enforce course ownership.

## Key Features

### Student Module

- Student registration and login.
- Browse published courses and view course details.
- Enroll in courses and retain enrollment after logging out or refreshing.
- Access chapter-wise learning content.
- Mark chapters as completed and track progress.
- Unlock quizzes after completing all required chapters.
- Submit quizzes and view results.
- View previous quiz attempts and quiz history.
- View enrolled courses and learning progress on the dashboard.
- Maintain individual enrollment and quiz records.

### Teacher Module

- Dedicated teacher login and dashboard.
- Role-based access control.
- View courses owned by the logged-in teacher.
- Create courses and save them as drafts or publish them immediately.
- View and edit course details.
- Publish and unpublish courses.
- View course status, chapter count, and enrollment count.
- Restrict course management to the course owner.

### Security Features

- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- Role-based middleware for student and teacher routes.
- Server-side quiz evaluation.
- Quiz answer keys excluded from questions returned to students.
- User-specific quiz attempt retrieval.
- Server-controlled course ownership.
- Input validation and duplicate enrollment/course prevention.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, Tailwind CSS |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcryptjs |
| API Communication | REST API, Fetch |
| Development Tools | VS Code, npm, Git, GitHub |

## System Architecture

LearnQuiz follows a client-server architecture. The React frontend communicates with the Express backend through REST API endpoints. The backend validates requests, authenticates users, applies role and ownership rules, and interacts with MongoDB through Mongoose.

```text
                STUDENT / TEACHER
                       |
                       v
              React Frontend (Vite)
                       |
                 REST API Requests
                       |
                       v
             Node.js + Express Server
                       |
          +------------+-------------+
          |            |             |
          v            v             v
     Auth & JWT    Role Middleware   Controllers
          |            |             |
          +------------+-------------+
                       |
                       v
                Mongoose Models
                       |
                       v
                 MongoDB Atlas
                       |
          Persistent Application Data
```

## Main Modules

### 1. Authentication and Authorization

Handles registration, login, password hashing, JWT generation, session validation, and role-based access.

New public registrations are assigned the student role. Teacher accounts are created through the dedicated backend setup script.

### 2. Course Management

Supports course creation, editing, publishing, and unpublishing by authenticated teachers. Each course is associated with its owner, and teachers cannot manage another teacher's courses.

### 3. Enrollment Management

Stores the relationship between students and courses. Duplicate enrollment is prevented, and each student's dashboard displays their own enrolled courses.

### 4. Learning and Progress Tracking

Stores completed chapter IDs against each enrollment and calculates progress based on completed chapters. Progress persists in MongoDB across sessions.

### 5. Quiz and Assessment

Retrieves eligible quizzes, validates submitted answers, calculates scores on the backend, and stores quiz attempts. Quiz access is restricted until the student completes the course chapters.

### 6. Teacher Dashboard

Displays course statistics and provides access to course creation and management features, including published and draft course listings.

## Database Design

LearnQuiz uses MongoDB, a document-oriented NoSQL database. Mongoose models define the structure and validation rules for application data.

| Collection | Purpose | Important fields |
|---|---|---|
| `users` | Student and teacher accounts | `name`, `email`, `password`, `role` |
| `courses` | Course information and chapters | `title`, `slug`, `description`, `chapters`, `status`, `instructorId` |
| `enrollments` | Student-course relationships and progress | `userId`, `courseId`, `completedChapters`, `progress`, `completed` |
| `quizzes` | Quiz questions and configuration | `courseId`, `questions`, `duration`, `passMark` |
| `quizattempts` | Individual quiz submissions and results | `userId`, `courseId`, `quizId`, `score`, `percentage`, `passed`, `answers` |

### Database Relationships

- A user can enroll in multiple courses.
- A course can have multiple student enrollments.
- Each enrollment connects one student to one course.
- Each course can have one quiz under the current design.
- A student can make multiple quiz attempts.
- Each course is associated with its owning teacher through `instructorId`.

MongoDB references connect related documents using their IDs. Unique indexes and server-side validation help prevent duplicate records.

### Data Persistence

The following information is stored in MongoDB:

- User account details and hashed passwords.
- Course information and chapter content.
- Student enrollments.
- Completed chapter IDs and learning progress.
- Quiz questions and answer keys.
- Quiz submissions, scores, and attempt history.

The frontend communicates with the backend to retrieve and update persistent data rather than relying on the earlier browser-based mock data for these features.

## REST API Overview

The backend exposes REST API endpoints for authentication, courses, enrollment, learning, quizzes, and teacher operations.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a student |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Validate the current session |
| GET | `/api/courses` | Retrieve published courses |
| GET | `/api/courses/:courseId` | Retrieve course details |
| POST | `/api/enrollment/:courseId` | Enroll in a course |
| GET | `/api/enrollment/my` | Retrieve the student's enrollments |
| GET | `/api/learning/:courseId` | Retrieve learning content and progress |
| POST | `/api/learning/:courseId/chapters/:chapterId/complete` | Mark a chapter complete |
| GET | `/api/quizzes/course/:courseId` | Retrieve an eligible quiz |
| POST | `/api/quizzes/:quizId/submit` | Submit quiz answers |
| GET | `/api/quizzes/attempts/my` | Retrieve the student's quiz history |
| GET | `/api/teacher/dashboard` | Retrieve teacher dashboard data |
| GET | `/api/teacher/courses` | Retrieve the teacher's courses |
| POST | `/api/teacher/courses` | Create a course |
| PATCH | `/api/teacher/courses/:courseId` | Edit course details |
| PATCH | `/api/teacher/courses/:courseId/status` | Publish or unpublish a course |

**Note:** Protected endpoints require a valid authentication token and, where applicable, the appropriate user role.

## Typical User Workflow

### Student Workflow

1. Register or log in.
2. Browse published courses.
3. Open a course and enroll.
4. Access the course from the student dashboard.
5. Study the chapters and mark them complete.
6. Complete all required chapters to unlock the quiz.
7. Submit quiz answers and view the result.
8. Review previous attempts and learning progress.

### Teacher Workflow

1. Log in using the Teacher option.
2. Open the teacher dashboard.
3. Create a course.
4. Save the course as a draft or publish it.
5. View and edit owned courses.
6. Publish or unpublish courses as needed.
7. Monitor available course and enrollment statistics.

## Project Folder Structure

```text
learnquiz/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── tests/
│   ├── utils/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── .env.example
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or a local MongoDB instance
- Git
- A code editor such as VS Code

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd learnquiz
```

Replace the placeholder with your actual GitHub repository URL.

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Example configuration:

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_long_random_secret
TEACHER_NAME=Your Teacher Name
TEACHER_EMAIL=teacher@example.com
TEACHER_PASSWORD=your_secure_password
```

Use your actual MongoDB connection string and strong, private credentials. Never commit `.env` to GitHub.

### 3. Seed the Database

Run these commands from the `backend` directory when the sample data is needed:

```bash
npm run seed:courses
npm run seed:quizzes
```

Create the initial teacher account:

```bash
npm run seed:teacher
```

The teacher setup script uses the configured teacher details. Follow the backend README for any additional ownership migration requirements before assigning the existing courses.

### 4. Start the Backend

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 5. Configure and Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create the frontend `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:5173`

### 6. Run Backend Tests and Build Checks

From the backend directory:

```bash
npm test
```

From the frontend directory:

```bash
npm run build
```

These commands check backend test suites and create a production frontend build, respectively.

## Security and Data Integrity

- Passwords are stored as bcrypt hashes rather than plaintext.
- JWTs authenticate protected requests.
- The server checks user roles for restricted endpoints.
- Teacher ownership is derived from the authenticated user, not from client-supplied owner IDs.
- Quiz scores are calculated by the backend.
- Correct answers are not exposed in the quiz question response.
- Student enrollment and quiz history are scoped to the authenticated student.
- Draft courses are excluded from public course browsing.
- Duplicate enrollments and duplicate course titles for the same teacher are prevented by application validation and database constraints where configured.

## Current Project Status

**Completed through Stage 8.3**

- Student authentication and registration.
- MongoDB course storage and public course browsing.
- Persistent student enrollment.
- Chapter-based learning progress.
- Quiz creation, submission, scoring, and attempt history.
- Teacher authentication and role-based access.
- Teacher dashboard and course statistics.
- Teacher-owned course creation and editing.
- Course publishing and draft management.

**Planned for later stages**

- Stage 8.4: Chapter management for teacher-created courses.
- Stage 8.5: Quiz and question management for teachers.

These features are not yet included in the completed implementation described above.

## Future Enhancements

- Teacher chapter creation and editing.
- Teacher quiz and question management.
- More detailed assessment feedback.
- Additional reporting and analytics.
- Deployment to a production hosting environment.
- Improved automated frontend and integration testing.

## Conclusion

LearnQuiz demonstrates the development of a full-stack online learning platform using React, Express.js, Node.js, and MongoDB. It integrates authentication, role-based authorization, course management, persistent learning progress, and server-side quiz evaluation into a single application.

The project provides a foundation for further improvements to teacher functionality and online learning experiences.

---

**Developed as an academic full-stack project.**