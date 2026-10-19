// Older versions kept mock data in this browser. It is not used any more, so remove it once:
//   - quiz attempts and chapter progress saved per student (learnquiz_progress_*, learnquiz_student_*)
//   - the mock account list from the very first version (learnquiz_users), which held passwords
export function removeLegacyBrowserData() {
  try {
    // Collect the keys first, then remove them (removing while looping would skip some).
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      keys.push(localStorage.key(i));
    }

    keys.forEach((key) => {
      if (
        key &&
        (key.startsWith('learnquiz_progress_') ||
          key.startsWith('learnquiz_student_') ||
          key === 'learnquiz_users')
      ) {
        localStorage.removeItem(key);
      }
    });
  } catch {
    // Storage may be blocked. Nothing to clean then.
  }
}
