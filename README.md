# Sporting Club Bengaluru: scblr.com (v1)

The official website of Sporting Club Bengaluru, built with [Astro](https://astro.build) as a fast static multi-page site.

```bash
npm install
npm run dev      # local dev server at http://localhost:4321
npm run build    # static site in dist/
```

Deploy `dist/` to any static host (Netlify, Vercel, Cloudflare Pages). Build command `npm run build`, output folder `dist`.

## Pages

| Page | File |
|---|---|
| Home | `src/pages/index.astro` |
| News (list + one page per story) | `src/pages/news/` |
| Academy (coming soon) | `src/pages/academy.astro` |
| Fan Club (free sign-up form) | `src/pages/fan-club.astro` |
| Club (story, honours, vision, training ground, gallery) | `src/pages/club.astro` |
| Trials (registration form) | `src/pages/trials.astro` |
| Sponsors (partner wall + Partner with SCB enquiry form) | `src/pages/sponsors.astro` |
| Contact (with maps) | `src/pages/contact.astro` |

## Updating content (no code needed)

| What | Where |
|---|---|
| Sponsors | `src/data/sponsors.json` (fill `name`, `logo`, `description`, `url` per slot) |
| Honours timeline | `src/data/honours.json` |
| Contact details, emails, addresses | `src/data/site.json` |
| Gallery | `src/data/gallery.json` |
| News stories | one markdown file per story in `src/content/news/` (see `README.md.txt` there) |
| Social accounts | `social` in `src/data/site.json`: an account shows in the top bar, footer and contact page once its `url` is filled |

The JSON and markdown files map directly onto a headless CMS (Decap, Sanity, etc.) in a later version.

## Sponsor logos

Logos are sized to look equally heavy, not to the same box. Each partner in `sponsors.json` has `logoAspect` (the logo's width ÷ height) and an optional `logoScale` nudge (1 = default). When you replace a logo, update its `logoAspect`.

## Photos

Photos live in `public/img/` as WebP at two widths. They were built from the club's Drive folder with:

```bash
python3 scripts/process-images.py <drive-folder> assets/crest-master.png
```

To add a photo, add a line to `PHOTOS` in the script and re-run it. The script also builds the favicons and the Open Graph share image (`public/og.jpg`).

## Design system

Tokens, type and components follow the build brief (section 3): gold `#E8C52A`, maroon `#80173E`, deep `#3A0A1C`, sky `#ADC0E8`; Archivo ultra-condensed for headings; tiger-stripe motif; light and dark mode. Everything is in `src/styles/global.css`.

## Forms

All three forms validate in the browser, then send through the site's Cloudflare Worker (`worker/index.ts`), which checks them again and emails them with [Resend](https://resend.com):
- Trial registration (`/api/forms/trial`) → operations@scblr.com, with the playing photo (images only) and the optional football CV (PDF or Word) attached, up to 10 MB each. Parent/guardian fields are required when the applicant is under 18.
- Sponsorship enquiry (`/api/forms/sponsor`) → sanjiv@scblr.com.
- Fan club sign-up (`/api/forms/fan`) → operations@scblr.com (or set a `FANS_TO` variable to send them elsewhere). Under-18s need a parent or guardian's name and consent.

Replying to one of these emails answers the person who filled in the form. Recipients and the sender address are set in `wrangler.jsonc` (`vars`).

**Fallback:** if the Worker can't send (no `RESEND_API_KEY` yet, network or server error), the form opens a pre-filled email to the same inbox in the visitor's own mail app, as before.

**Setup (once):**
1. Create a Resend account, add the domain `scblr.com`, and add the DNS records Resend shows in Cloudflare (they use `send.scblr.com` and `resend._domainkey`, so Google Workspace email is not affected). Wait until Resend shows the domain as verified.
2. Create a Resend API key (sending access).
3. In Cloudflare: Workers & Pages → scb-website → Settings → Variables and Secrets → add a **Secret** named `RESEND_API_KEY` with that key.

**Spam check (optional):** create a Turnstile widget for scblr.com in Cloudflare, put its site key in `turnstileSiteKey` in `src/data/site.json`, and add its secret key as the secret `TURNSTILE_SECRET`. A hidden honeypot field is always on.

**Testing locally:** `npm run build`, then `npx wrangler dev`. Without a key the API answers 503 and the forms fall back to email.

## Waiting on content from the club

The Squad and Fixtures pages were removed until the club has real content for them. The News page is live but empty until the club sends stories; the home page shows a Latest news section automatically once a story exists. The site has no image placeholders.

- Home ground name
- New Facebook, YouTube and X links (Instagram is live)
- First news stories
- Club approval of the sponsor descriptions (written from each company's website)

## To confirm with the club

- Kannada line in the top bar ("ನಮ್ಮ ಬೆಂಗಳೂರು, ನಮ್ಮ ಕ್ಲಬ್": "Our Bengaluru, our club")
- Sponsorship enquiries going to sanjiv@scblr.com
- One-line descriptions of each sponsorship opportunity, and the trial form's position list
