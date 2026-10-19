// Assigns every course that has no owner yet to your teacher account.
// Run this once after adding course ownership (Stage 8.2). Safe to run again.
//
//   1. Create the teacher first:   npm run seed:teacher
//   2. Make sure TEACHER_EMAIL in backend/.env is that teacher's email.
//   3. See what would change:      npm run migrate:course-owner -- --dry-run
//   4. Do it:                      npm run migrate:course-owner
//
// Only the `instructorId` field of unowned courses is written. Nothing is deleted or recreated,
// and courses that already have an owner are never changed.

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { assignUnownedCourses } = require('../utils/courseOwnership');

const run = async () => {
  const dryRun = process.argv.includes('--dry-run');

  if (!process.env.TEACHER_EMAIL) {
    console.error('Set TEACHER_EMAIL in your .env file to the teacher who should own the courses.');
    process.exit(1);
  }

  await connectDB();
  const result = await assignUnownedCourses(process.env.TEACHER_EMAIL, { dryRun });

  let exitCode = 0;
  switch (result.status) {
    case 'invalid_email':
      console.error('TEACHER_EMAIL is not a valid email address.');
      exitCode = 1;
      break;
    case 'no_teacher':
      console.error(`No account found for ${result.email}. Run npm run seed:teacher first.`);
      exitCode = 1;
      break;
    case 'not_teacher':
      console.error(`${result.email} is not a teacher account, so no courses were assigned.`);
      exitCode = 1;
      break;
    case 'dry_run':
      console.log(
        `Dry run for ${result.email}: ${result.total} courses in total, ${result.unowned} without an owner ` +
          `(would be assigned), ${result.alreadyMine} already owned by this teacher, ` +
          `${result.ownedByOthers} owned by another teacher. Nothing was changed.`
      );
      if (result.unowned > 0) console.log(`Would assign: ${result.unownedSlugs.join(', ')}`);
      break;
    default:
      console.log(
        `${result.assigned} course(s) assigned to ${result.email}. ` +
          `${result.alreadyMine} were already theirs.`
      );
      if (result.assigned > 0) console.log(`Assigned: ${result.unownedSlugs.join(', ')}`);
  }

  // Courses that belong to a different teacher are never changed, only reported.
  if (result.ownedByOthers > 0) {
    console.log(`${result.ownedByOthers} course(s) belong to a different teacher and were left unchanged:`);
    result.ownedByOthersList.forEach((course) =>
      console.log(`  - ${course.slug} ("${course.title}"), owner id ${course.ownerId}`)
    );
  }

  await mongoose.disconnect();
  process.exit(exitCode);
};

run().catch(async (error) => {
  console.error(`Migration failed: ${error.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
