import { writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_URL = (process.env.SITE_URL || 'https://mlsaclubgiki.tech').replace(/\/$/, '');
const API_URL = (process.env.VITE_API_URL || 'http://localhost:5000').trim().replace(/\/$/, '');
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// CI/local builds point at localhost where no API runs: skip instead of failing.
if (/localhost/.test(API_URL)) {
  console.warn(`generate-feed: API is ${API_URL}, skipping feed.xml`);
  process.exit(0);
}
if (!existsSync(dist)) {
  console.error('generate-feed: dist/ not found. Run vite build first.');
  process.exit(1);
}

// Render may be asleep: long timeout + retries.
async function getJson(path, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn(`generate-feed: ${path} attempt ${i}/${tries} failed: ${err.message}`);
      if (i === tries) throw err;
      await new Promise((r) => setTimeout(r, 5000 * i));
    }
  }
}

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toText = (s) =>
  String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const short = (s, n = 200) => {
  const t = toText(s);
  return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…';
};

try {
  const [blogs, podcasts] = await Promise.all([getJson('/api/blogs'), getJson('/api/podcasts')]);

  const items = [
    ...blogs.map((b) => ({
      title: b.title,
      date: new Date(b.createdAt),
      description: short(b.content),
      link: `${SITE_URL}/blogs/${b.slug || b.id}`,
    })),
    ...podcasts.map((p) => ({
      title: p.title,
      date: new Date(p.date),
      description: short(p.description),
      link: `${SITE_URL}/podcasts/${p.id}`,
    })),
  ]
    .filter((i) => i.title && !Number.isNaN(i.date.getTime()))
    .sort((a, b) => b.date - a.date);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Microsoft Club GIKI</title>
    <link>${SITE_URL}/</link>
    <description>New blog posts and Logikal podcast episodes from Microsoft Club GIKI.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items
  .map(
    (i) => `    <item>
      <title>${esc(String(i.title).trim())}</title>
      <link>${esc(i.link)}</link>
      <guid isPermaLink="true">${esc(i.link)}</guid>
      <pubDate>${i.date.toUTCString()}</pubDate>
      <description>${esc(i.description)}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>
`;

  writeFileSync(join(dist, 'feed.xml'), xml);
  console.log(`generate-feed: wrote feed.xml (${items.length} items)`);
} catch (err) {
  console.error(`generate-feed: failed, not shipping an empty feed: ${err.message}`);
  process.exit(1);
}