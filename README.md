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

The JSON and markdown files map directly onto a headless CMS (Decap, Sanity, etc.) in a later version.

## Photos

Photos live in `public/img/` as WebP at two widths. They were built from the club's Drive folder with:

```bash
python3 scripts/process-images.py <drive-folder> assets/crest-master.png
```

To add a photo, add a line to `PHOTOS` in the script and re-run it. The script also builds the favicons and the Open Graph share image (`public/og.jpg`).

## Design system

Tokens, type and components follow the build brief (section 3): gold `#E8C52A`, maroon `#80173E`, deep `#3A0A1C`, sky `#ADC0E8`; Archivo ultra-condensed for headings; tiger-stripe motif; light and dark mode. Everything is in `src/styles/global.css`.

## Forms (v1)

Both forms validate in the browser, then open a pre-filled email (`mailto:`):
- Trial registration → operations@scblr.com. Shows parent/guardian fields when the applicant is under 18.
- Sponsorship enquiry → sanjiv@scblr.com.

**v2:** replace `mailto` with a real backend that emails submissions with the photo attached (see `src/lib/forms.ts`). A honeypot field is already in place.

## Waiting on content from the club

The News, Squad and Fixtures pages were removed until the club has real content for them (stories, squad list and photos, fixtures and results). The site has no image placeholders.

- Home ground name
- A high-res Kauvery Hospital logo (current one is from kauveryhospital.com, 148 px); the club should approve the sponsor descriptions (written from each company's website)
- Social media handles

## To confirm with the club

- Kannada line in the top bar ("ನಮ್ಮ ಬೆಂಗಳೂರು, ನಮ್ಮ ಕ್ಲಬ್": "Our Bengaluru, our club")
- Sponsorship enquiries going to sanjiv@scblr.com
- One-line descriptions of each sponsorship opportunity, and the trial form's position list
