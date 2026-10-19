// Works out a student's progress from the chapters they actually completed.
// Safe for courses with no chapters (no division by zero) and ignores any completed id
// that no longer matches a chapter in the course.
const calculateProgress = (course, enrollment) => {
  const chapterIds = (course.chapters || []).map((chapter) => String(chapter._id));
  const done = new Set((enrollment.completedChapters || []).map(String));

  // Keep course order and drop duplicates / unknown ids.
  const completedChapterIds = chapterIds.filter((id) => done.has(id));

  const totalChapters = chapterIds.length;
  const completedCount = completedChapterIds.length;

  let percent = 0;
  if (totalChapters > 0) {
    // Never show 100% until every chapter is really done.
    percent =
      completedCount === totalChapters
        ? 100
        : Math.min(99, Math.round((completedCount / totalChapters) * 100));
  }

  return {
    completedChapterIds,
    completedCount,
    totalChapters,
    percent,
    completed: totalChapters > 0 && completedCount === totalChapters,
  };
};

module.exports = { calculateProgress };
