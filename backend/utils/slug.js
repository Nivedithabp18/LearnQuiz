// Turns a course title into the URL name used in links (same style as the seeded courses):
// lowercase letters, numbers and single dashes, e.g. "Intro to C++!" -> "intro-to-c".
const OBJECT_ID_LOOK_ALIKE = /^[a-f0-9]{24}$/;

const slugify = (title) => {
  let slug = String(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // drop accents: "Café" -> "Cafe"
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

  if (!slug) slug = 'course'; // a title with no letters or numbers
  // A 24-character hex slug would be mistaken for a MongoDB id in links, so avoid that shape.
  if (OBJECT_ID_LOOK_ALIKE.test(slug)) slug = `${slug}-course`;
  return slug;
};

module.exports = { slugify };
