export type RankableArticle = {
  id: string;
  category: string;
  publishedAt: string | null;
  saved: boolean;
};

/**
 * Ranks cached news articles purely from explicit user-selected topics and (optionally)
 * local saved/reading affinity. Never inspects health, weight, sleep, or wellness data.
 */
export function rankArticlesForUser<T extends RankableArticle>(
  articles: T[],
  options: {
    selectedTopics: string[];
    useReadingActivity: boolean;
    savedCategoryCounts?: Record<string, number>;
    readArticleIds?: Set<string>;
  }
): T[] {
  const topicSet = new Set(options.selectedTopics.map((t) => t.toLowerCase()));
  const savedCounts = options.savedCategoryCounts ?? {};
  const readIds = options.readArticleIds ?? new Set<string>();

  return [...articles].sort((a, b) => {
    const score = (article: T) => {
      let value = 0;
      const cat = article.category.toLowerCase();
      if (topicSet.has(cat)) value += 100;
      if (options.useReadingActivity) {
        value += (savedCounts[article.category] ?? 0) * 15;
        if (readIds.has(article.id)) value -= 10;
      }
      return value;
    };
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    const dateA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const dateB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return dateB - dateA;
  });
}
