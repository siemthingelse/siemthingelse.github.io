import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDatetime: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // Idioma del post. Les traduccions van a src/content/blog/<lang>/<slug>.md
    lang: z.enum(['en', 'es', 'ca']).default('en'),
  }),
});

export const collections = { blog };
