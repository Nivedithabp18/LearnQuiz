# LearnQuiz Backend (Stage 2)

Express + MongoDB (Mongoose) foundation. Only the server, database connection,
`/api/health`, and the five models exist so far.

## Setup

```bash
cd backend
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# edit .env and set MONGO_URI
npm run dev              # or: npm start
```

Test: http://localhost:5000/api/health

## Courses (Stage 4)

Add the sample courses to MongoDB (safe to run again, it never duplicates):

```bash
npm run seed:courses
```

Public endpoints:

- `GET /api/courses` - all courses (chapter titles only)
- `GET /api/courses/:id` - one course with full chapters. `:id` is the MongoDB id or the slug, e.g. `python-programming`.

## Enrollment (Stage 5)

All enrollment endpoints need `Authorization: Bearer <token>`. `:courseId` is the course slug
(e.g. `python-programming`) or its MongoDB id.

- `POST /api/enrollment/:courseId` - enroll the logged-in student (201, or 409 if already enrolled)
- `GET /api/enrollment/my` - the logged-in student's enrolled courses
- `GET /api/enrollment/check/:courseId` - `{ "enrolled": true | false }`

No database schema change: the existing `Enrollment` model and its unique `userId + courseId` index are used as they were.

## Learning content and chapter progress (Stage 6)

All routes need `Authorization: Bearer <token>` and an enrollment in the course.
`:courseId` is the slug or MongoDB id; `:chapterId` is the chapter's `_id` from the course.

- `GET /api/learning/:courseId` - course with full chapters + the student's progress
- `GET /api/learning/:courseId/progress` - progress only
- `POST /api/learning/:courseId/chapters/:chapterId/complete` - mark a chapter complete (safe to repeat)

Progress shape: `{ completedChapterIds, completedCount, totalChapters, percent, completed }`.

Status codes: 400 bad course/chapter id, 401 not logged in, 403 not enrolled, 404 unknown course or chapter not in that course.

Schema change: `Enrollment.completedChapters` (array of chapter `_id`s, default `[]`). Existing enrollments need no migration.
`npm run seed:courses` now updates existing chapters in place, so re-running it keeps chapter ids and students' progress.

## Quizzes and quiz history (Stage 7)

Seed the sample quizzes (after `npm run seed:courses`; safe to run again, never duplicates):

```bash
npm run seed:quizzes
```

All routes need `Authorization: Bearer <token>`. `:courseId` is the course slug or id.

- `GET /api/quizzes/course/:courseId` - the quiz questions and options. Needs enrollment and every chapter finished. **Correct answers are never sent.**
- `POST /api/quizzes/:quizId/submit` - body `{ "answers": [{ "questionId": "...", "selectedOption": 0 }], "timeTakenSeconds": 120, "autoSubmitted": false }`. The server marks the quiz and stores the attempt. A score, percentage or pass/fail sent by the browser is ignored.
- `GET /api/quizzes/attempts/my` - the logged-in student's attempts, newest first
- `GET /api/quizzes/attempts/:attemptId` - one of the student's own attempts (someone else's returns 404)

Status codes: 400 invalid id or answers, 401 not logged in, 403 not enrolled (`reason: "not_enrolled"`) or chapters unfinished (`reason: "chapters_incomplete"`), 404 not found.

The pass mark is stored on each quiz (`passMark`, default 50).
Also new: `GET /api/courses/:id` and `GET /api/learning/:courseId` include a `quiz` summary (question count, minutes, pass mark; no questions).

Schema changes: `Quiz.passMark` and a unique index on `Quiz.courseId`; `QuizAttempt` now also stores course, quiz title, totals, pass/fail, per-question answers and timing.

## Teacher accounts and roles (Stage 8.1)

Public registration (`POST /api/auth/register`) **always creates a student**. Any `role` in the request is ignored.
The only way to get a teacher account is the setup script:

1. Add to `backend/.env` (choose your own values; do not commit the real password):
   ```env
   TEACHER_NAME=Your Name
   TEACHER_EMAIL=teacher@example.com
   TEACHER_PASSWORD=a-long-password-of-your-choice
   ```
2. Run `npm run seed:teacher`.

It is safe to run again: an existing teacher is left exactly as it is (the password is never reset), and an email that already belongs to a student is refused, not changed. The password is stored as a bcrypt hash.

Role checks: `middleware/roleMiddleware.js` exports `requireRole(...roles)` (use after `protect`): 401 if not logged in, 403 for the wrong role. The role is read from the database, not from the request.

- `/api/enrollment`, `/api/learning`, `/api/quizzes` are student-only
- `/api/teacher/*` is teacher-only (`GET /api/teacher/dashboard` for now)
- `/api/auth/*` and `/api/courses` are unchanged

## Course ownership and the teacher dashboard (Stage 8.2)

`Course.instructorId` links each course to the teacher who owns it (a reference to `User`, taken from the logged-in
teacher's id, never from the request). The old `instructor` field is still the name students see. `Course.status`
(`published` or `draft`, default `published`) is new too; a course with no status counts as published.
Courses made before this stage have no owner until you run the migration.

**Assign the existing courses to your teacher** (run once; safe to repeat):

```bash
# TEACHER_EMAIL in backend/.env must be an existing teacher account (create one with: npm run seed:teacher)
npm run migrate:course-owner -- --dry-run     # shows what would change, writes nothing
npm run migrate:course-owner                  # assigns courses that have no owner
```

Only the `instructorId` of courses with NO owner is written (one `updateMany`). Course ids, slugs, chapters, enrollments,
progress, quizzes and attempts are not modified, and nothing is deleted or recreated. A course that already belongs to a
different teacher is left unchanged and listed in the output. It fails with a clear message if the `TEACHER_EMAIL` account
does not exist or is not a teacher.

**Verify in MongoDB Atlas that nothing else changed.** Run this before and after the migration
(`mongosh` with your connection string; collection names are `courses`, `enrollments`, `quizzes`, `quizattempts`):

```bash
mongosh "<your MONGO_URI>" --quiet --eval 'printjson(db.courses.find({}, {slug:1, "chapters._id":1}).sort({slug:1}).toArray())' > courses-before.json
mongosh "<your MONGO_URI>" --quiet --eval 'printjson(db.enrollments.find().sort({_id:1}).toArray())' > enrollments-before.json
mongosh "<your MONGO_URI>" --quiet --eval 'print(db.quizzes.countDocuments(), db.quizattempts.countDocuments())' > counts-before.txt

npm run migrate:course-owner

# repeat the three commands writing to courses-after.json, enrollments-after.json, counts-after.txt, then:
diff courses-before.json courses-after.json          # no output = every course _id, slug and chapter _id is identical
diff enrollments-before.json enrollments-after.json  # no output = every enrollment (and its completedChapters) is identical
diff counts-before.txt counts-after.txt              # no output = same number of quizzes and quiz attempts

mongosh "<your MONGO_URI>" --quiet --eval 'printjson(db.courses.find({}, {slug:1, instructorId:1}).toArray())'   # owners are now set
```

Teacher-only endpoints (401 not logged in, 403 for students). Each returns only the logged-in teacher's own data;
a teacher id in the URL, query or body is ignored:

- `GET /api/teacher/stats` - `{ stats: { totalCourses, publishedCourses, draftCourses, totalEnrollments, totalStudents }, recentEnrollments: [...] }`
  (`totalEnrollments` counts enrollment records, one per student per course, so none is counted twice; `totalStudents` counts each student once;
  recent items hold the student's name and the course, never an email)
- `GET /api/teacher/courses` - the teacher's courses with `slug`, `title`, `category`, `difficulty`, `status`, `chapterCount`, `enrollmentCount`
- `GET /api/teacher/dashboard` - unchanged from Stage 8.1

Drafts: `GET /api/courses` and `GET /api/courses/:id` do not show draft courses, and a draft cannot be newly enrolled in.
Students already enrolled in a course keep their access if it later becomes a draft. There is no screen to change a status yet (Stage 8.3).
`npm run seed:courses` does not overwrite ownership or status.

## Teacher course management (Stage 8.3)

All endpoints are teacher-only (401 not logged in, 403 for students) and work on the logged-in teacher's own courses.
The owner is always the logged-in teacher (`req.user`); an `instructorId` in a request is ignored. Every read and write
includes the owner in its database filter. A course that does not exist and a course owned by someone else both
answer **404**, so other teachers' courses cannot be detected. `:courseId` is the course slug or MongoDB id (400 if malformed).

- `POST /api/teacher/courses` - body `{ title, description, category, difficulty?, instructor?, status? }`
  (`status` is `draft` by default or `published`). Returns 201. The slug is generated from the title
  (`Intro to C++` -> `intro-to-c`, then `-2`, `-3` ... if taken) and never changes afterwards. 400 with a message per field for invalid
  data, 409 if the same teacher already has a course with that title.
- `GET /api/teacher/courses/:courseId` - full details of one own course (chapter titles only, no lesson text)
- `PATCH /api/teacher/courses/:courseId` - edit `title`, `description`, `category`, `difficulty`, `instructor`.
  Anything else (`instructorId`, `slug`, `status`, `chapters`, `_id`) is ignored. The same document is updated in place.
- `PATCH /api/teacher/courses/:courseId/status` - body `{ "status": "published" | "draft" }` (publish / unpublish)

Limits: title 3-120, description 10-2000, category 2-60, instructor name 2-100 characters.
Drafts stay out of the public catalogue and cannot be newly enrolled in; students already enrolled keep access.
There is no delete, and chapters and quizzes cannot be edited yet.

**Warning:** `npm run seed:courses` resets title, description, category, difficulty, instructor and chapters of the four
seeded courses to the seed values, so do not re-run it after editing them on the website (owner and status are kept).

### Running the tests

```bash
npm test
```

Runs the 405 checks in `tests/`. They use in-memory stand-ins for the database and for Express, so they need neither MongoDB nor a
running server. They use your installed `jsonwebtoken` and `bcryptjs`. They do not exercise Mongoose's own validation or real MongoDB queries.
