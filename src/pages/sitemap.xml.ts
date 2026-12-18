// Sitemap for search engines: every page in src/pages (404 and dynamic routes excluded) plus each news story.
import site from '../data/site.json';
import { getNews } from '../lib/news';

const pages = Object.keys(import.meta.glob('./**/*.astro'))
  .map(p => p.replace('./', '').replace('.astro', ''))
  .filter(p => p !== '404' && !p.includes('['))
  .map(p => p.replace(/(^|\/)index$/, ''))
  .map(p => (p === '' ? '/' : `/${p}/`));

export async function GET() {
  const stories = (await getNews()).map(e => `/news/${e.id}/`);
  const all = [...new Set([...pages, ...stories])].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
  const urls = all.map(p => `  <url><loc>${new URL(p, site.url).href}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
