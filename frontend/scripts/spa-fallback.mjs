import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const indexHtml = join(dist, 'index.html');

if (!existsSync(indexHtml)) {
  console.error('spa-fallback: dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const SITE_URL = 'https://mlsaclubgiki.tech';
const SITE_NAME = 'Microsoft Club GIKI';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;
const PROGRAM_TAGLINE = 'Microsoft Club GIKI Flagship Program';

// Known client-side routes that Google/crawlers may request directly.
// Each path gets a real folder + index.html so GitHub Pages returns HTTP 200.
//
// Link previews (LinkedIn, WhatsApp, Facebook) don't run JavaScript, so the
// <Seo> tags React adds never reach them. Each route's HTML gets its own
// title, description and image here instead.
// Keep these in sync with the <Seo> props on each page.
// `canonical` is set when a route is an alias of another page.
const routes = [
  {
    path: 'events',
    title: 'Events',
    description:
      'Upcoming and past Microsoft Club GIKI events, workshops, and hackathons at Ghulam Ishaq Khan Institute.',
  },
  {
    path: 'members',
    title: 'Members',
    description:
      'Meet the current members and alumni of Microsoft Club GIKI at Ghulam Ishaq Khan Institute.',
  },
  {
    path: 'projects',
    title: 'Projects',
    description:
      'Explore projects built by Microsoft Club GIKI members across web, AI, cloud, and more.',
  },
  {
    path: 'partners',
    title: 'Partners',
    description:
      'Organizations and collaborators who have worked with Microsoft Club GIKI.',
  },
  {
    path: 'podcasts',
    title: 'Logikal Podcast',
    description:
      'Listen to Logikal, the Microsoft Club GIKI podcast featuring guests from industry and academia.',
  },
  {
    path: 'blogs',
    title: 'Blogs',
    description:
      'Articles and insights from Microsoft Club GIKI members on tech, community, and campus life.',
  },
  {
    path: 'blogs/submit',
    title: 'Submit a Blog',
    description:
      'Write a blog post for Microsoft Club GIKI. Posts go live once an admin approves them.',
  },
  {
    path: 'inductions',
    title: 'Inductions 2026',
    description:
      'Microsoft Club GIKI Inductions 2026 applications are closed. Follow the club for future recruitment updates.',
  },
  { path: 'waiting-list', sameAs: 'inductions' },
  { path: 'inductions-waiting-list', sameAs: 'inductions' },
  // Flagship programs: titles and taglines from src/data/flagshipPrograms.ts
  { path: 'programs/hacksummer', title: 'Hacksummer', description: PROGRAM_TAGLINE },
  { path: 'programs/code-till-sehri', title: 'Code Till Sehri', description: PROGRAM_TAGLINE },
  { path: 'programs/micathon', title: 'Micathon', description: PROGRAM_TAGLINE },
  {
    path: 'work-with-us',
    title: 'Work with us',
    description:
      'Collaborate, sponsor, or partner with Microsoft Club GIKI. Reach us by email, LinkedIn, Instagram, YouTube, or WhatsApp.',
  },
  { path: 'contact', title: 'Contact', description: 'Write to Microsoft Club GIKI.' },
  { path: 'admin', noIndex: true },
  { path: 'admin/login', noIndex: true },
  { path: 'admin/dashboard', noIndex: true },
];

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Replaces the first matching tag; fails the build if index.html changes shape.
const replaceTag = (html, pattern, replacement, route) => {
  if (!pattern.test(html)) {
    throw new Error(`spa-fallback: ${route}: could not find ${pattern} in index.html`);
  }
  return html.replace(pattern, replacement);
};

const metaTag = (attr, key) =>
  new RegExp(`<meta\\s+${attr}="${key.replace(/:/g, '\\:')}"[\\s\\S]*?\\/?>`);

const withRouteMeta = (html, route) => {
  if (route.noIndex) {
    return replaceTag(
      html,
      metaTag('name', 'robots'),
      '<meta name="robots" content="noindex, nofollow" />',
      route.path
    );
  }

  const source = route.sameAs ? routes.find((r) => r.path === route.sameAs) : route;
  const title = escapeAttr(
    source.title.includes(SITE_NAME) ? source.title : `${source.title} | ${SITE_NAME}`
  );
  const description = escapeAttr(source.description);
  const url = escapeAttr(`${SITE_URL}/${source.path}`);
  const image = escapeAttr(source.image || DEFAULT_IMAGE);

  const tags = [
    [/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`],
    [metaTag('name', 'description'), `<meta name="description" content="${description}" />`],
    [/<link\s+rel="canonical"[\s\S]*?\/?>/, `<link rel="canonical" href="${url}" />`],
    [metaTag('property', 'og:url'), `<meta property="og:url" content="${url}" />`],
    [metaTag('property', 'og:title'), `<meta property="og:title" content="${title}" />`],
    [
      metaTag('property', 'og:description'),
      `<meta property="og:description" content="${description}" />`,
    ],
    [metaTag('property', 'og:image'), `<meta property="og:image" content="${image}" />`],
    [metaTag('name', 'twitter:title'), `<meta name="twitter:title" content="${title}" />`],
    [
      metaTag('name', 'twitter:description'),
      `<meta name="twitter:description" content="${description}" />`,
    ],
    [metaTag('name', 'twitter:image'), `<meta name="twitter:image" content="${image}" />`],
  ];

  return tags.reduce(
    (out, [pattern, replacement]) => replaceTag(out, pattern, replacement, route.path),
    html
  );
};

const baseHtml = readFileSync(indexHtml, 'utf8');

for (const route of routes) {
  const targetDir = join(dist, route.path);
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(join(targetDir, 'index.html'), withRouteMeta(baseHtml, route));
  console.log(`spa-fallback: ${route.path}/index.html`);
}

// Keep deep links (/events/:id, /blogs/:id) working in browsers.
// Note: GitHub Pages still serves this with status 404 for unknown paths.
copyFileSync(indexHtml, join(dist, '404.html'));
console.log('spa-fallback: 404.html <- index.html');
