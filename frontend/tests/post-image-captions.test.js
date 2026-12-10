/** @jest-environment node */
// Every AI-generated blog card image must carry "(KI-generiert)" at the end of imageText.
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const postsDir = path.resolve(__dirname, '../src/posts');
const posts = fs.readdirSync(postsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((year) => fs.readdirSync(path.join(postsDir, year.name))
    .filter((name) => name.endsWith('.md'))
    .map((name) => `${year.name}/${name}`));

const withGeneratedCardImage = posts.filter((post) => {
  const { image } = matter(fs.readFileSync(path.join(postsDir, post), 'utf8')).data;
  return typeof image === 'string' && image.startsWith('/images/blog_card_images/');
});

test('there are posts with generated card images to check', () => {
  expect(withGeneratedCardImage.length).toBeGreaterThan(0);
});

test.each(withGeneratedCardImage)('%s: caption ends with "(KI-generiert)"', (post) => {
  const { imageText } = matter(fs.readFileSync(path.join(postsDir, post), 'utf8')).data;
  expect(typeof imageText).toBe('string');
  expect(imageText).toMatch(/\S \(KI-generiert\)$/);
  expect(imageText).not.toMatch(/KI-generiertes Symbolbild|\. \(KI-generiert\)$/);
  expect(imageText.match(/KI-generiert/g)).toHaveLength(1);
});
