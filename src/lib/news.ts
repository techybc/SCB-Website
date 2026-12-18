import { getCollection } from 'astro:content';
// Published stories, newest first.
export const getNews = async () =>
  (await getCollection('news', e => !e.data.draft)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
