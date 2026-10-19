// Adds the sample quizzes (one per sample course) to MongoDB.
// Safe to run more than once: an existing quiz is updated in place, never duplicated.
// Questions are updated in place (matched by position) so their ids stay the same and old
// quiz attempts keep pointing at valid questions.
//
// Run the course seed first, then:  npm run seed:quizzes

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');
const sampleQuizzes = require('./quizzes.json');

const seed = async () => {
  await connectDB();

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const data of sampleQuizzes) {
    const course = await Course.findOne({ slug: data.courseSlug });
    if (!course) {
      skipped += 1;
      console.log(`Skipped "${data.title}": course "${data.courseSlug}" not found. Run npm run seed:courses first.`);
      continue;
    }

    const { courseSlug, questions, ...fields } = data;
    const existing = await Quiz.findOne({ courseId: course._id });

    if (existing) {
      existing.set(fields);
      questions.forEach((questionData, index) => {
        if (existing.questions[index]) {
          existing.questions[index].set(questionData);
        } else {
          existing.questions.push(questionData);
        }
      });
      while (existing.questions.length > questions.length) existing.questions.pop();
      await existing.save();
      updated += 1;
      console.log(`Updated: ${data.title}`);
    } else {
      await Quiz.create({ ...fields, courseId: course._id, questions });
      created += 1;
      console.log(`Created: ${data.title}`);
    }
  }

  console.log(`Done. ${created} created, ${updated} updated, ${skipped} skipped.`);
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
