// Photos are pre-built by scripts/process-images.py into public/img/<slug>-<width>.webp
const LANDSCAPE = new Set(['team-photo', 'celebration', 'handshakes', 'keeper-dive']);
export function srcset(slug: string) {
  const [big, small] = LANDSCAPE.has(slug) ? [2400, 1200] : [1200, 640];
  return { src: `/img/${slug}-${small}.webp`, srcset: `/img/${slug}-${small}.webp ${small}w, /img/${slug}-${big}.webp ${big}w` };
}
export const fmtDate = (d?: Date) =>
  d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
