// Adds the sample courses to MongoDB.
// Safe to run more than once: a course that already exists (same slug) is updated, not duplicated.
// NOTE: updating resets that course's title, description, category, difficulty, instructor and chapters to the
// values in courses.json, which would undo edits a teacher made on the website. Owner and status are kept.
//
// Run from the backend folder:  npm run seed:courses

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Course = require('../models/Course');
const sampleCourses = require('./courses.json');

const seed = async () => {
  await connectDB();

  let created = 0;
  let updated = 0;

  // One at a time, so the courses keep their order.
  for (const data of sampleCourses) {
    const existing = await Course.findOne({ slug: data.slug });

    if (existing) {
      // Update chapters in place (matched by position) instead of replacing the whole array.
      // Replacing it would give every chapter a new _id and wipe students' saved progress.
      const { chapters, ...fields } = data;
      existing.set(fields);
      chapters.forEach((chapterData, index) => {
        if (existing.chapters[index]) {
          existing.chapters[index].set(chapterData);
        } else {
          existing.chapters.push(chapterData);
        }
      });
      while (existing.chapters.length > chapters.length) existing.chapters.pop();
      await existing.save();
      updated += 1;
      console.log(`Updated: ${data.title} (title, description, category, difficulty, instructor and chapters were reset to the seed values; owner and status were kept)`);
    } else {
      await Course.create(data);
      created += 1;
      console.log(`Created: ${data.title}`);
    }
  }

  console.log(`Done. ${created} created, ${updated} updated.`);
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
