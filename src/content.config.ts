import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    category: z.string(),
    summary: z.string(),
    date: z.coerce.date().optional(),
    image: z.string(),          // slug from public/img, e.g. "team-photo"
    imageAlt: z.string(),
    order: z.number().default(99), // lower = higher on the page (used when no date)
    sample: z.boolean().default(false),
  }),
});

export const collections = { news };
