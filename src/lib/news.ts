// Newest first when dated; undated (sample) stories fall back to `order`.
export const sortNews = <T extends { data: { date?: Date; order: number } }>(items: T[]) =>
  [...items].sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0) || a.data.order - b.data.order);
