import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// News stories: one Markdown file per story in src/content/news/ (see README, "Adding a news story").
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z.string().default('Club news'),
    summary: z.string(),
    image: z.string().optional(),    // slug of a photo in public/img (e.g. "celebration"), or a path like "/img/news/kit-launch.jpg"
    imageAlt: z.string().optional(),
    draft: z.boolean().default(false), // true = not published
  }),
});

export const collections = { news };
