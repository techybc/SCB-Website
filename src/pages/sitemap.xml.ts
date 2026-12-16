// Sitemap for search engines, built from the pages in src/pages (404 excluded).
import site from '../data/site.json';

const pages = Object.keys(import.meta.glob('./*.astro'))
  .map(p => p.replace('./', '').replace('.astro', ''))
  .filter(p => p !== '404')
  .map(p => (p === 'index' ? '/' : `/${p}/`))
  .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));

export function GET() {
  const urls = pages.map(p => `  <url><loc>${new URL(p, site.url).href}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
