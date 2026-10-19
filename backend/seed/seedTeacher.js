// Creates the teacher account. The only way to get a teacher account: public registration
// always creates students.
//
// 1. Put these in backend/.env (choose your own values; never commit the real password):
//      TEACHER_NAME=Your Name
//      TEACHER_EMAIL=teacher@example.com
//      TEACHER_PASSWORD=a-long-password-of-your-choice
// 2. Run from the backend folder:  npm run seed:teacher
//
// Safe to run more than once: an existing teacher is left exactly as it is (the password is
// never reset), and an email that already belongs to a student is refused, not changed.

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { readTeacherEnv, ensureTeacher } = require('../utils/teacherSetup');

const run = async () => {
  const details = readTeacherEnv(process.env);
  if (details.error) {
    console.error(details.error);
    process.exit(1);
  }

  await connectDB();
  const { status } = await ensureTeacher(details);

  if (status === 'created') {
    console.log(`Teacher account created for ${details.email}. You can log in as a Teacher now.`);
  } else if (status === 'exists') {
    console.log(`A teacher account for ${details.email} already exists. Nothing was changed (password kept).`);
  } else {
    console.error(
      `${details.email} is already registered as a student, so it was not changed. ` +
        'Use a different TEACHER_EMAIL for the teacher account.'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(`Teacher setup failed: ${error.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
