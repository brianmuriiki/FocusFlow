import { rankArticlesForUser } from './newsPersonalization';

describe('local news personalization', () => {
  const articles = [
    { id: '1', category: 'Health', publishedAt: '2026-12-22T10:00:00.000Z', saved: false },
    { id: '2', category: 'Technology', publishedAt: '2026-12-21T10:00:00.000Z', saved: false },
    { id: '3', category: 'Science', publishedAt: '2026-12-22T09:00:00.000Z', saved: false },
  ];

  it('prioritizes explicitly selected topics over unselected categories', () => {
    const ranked = rankArticlesForUser(articles, {
      selectedTopics: ['Technology', 'Science'],
      useReadingActivity: false,
    });
    expect(ranked.map((a) => a.id)).toEqual(['3', '2', '1']);
  });

  it('boosts saved topic affinity and lowers already-read stories only when enabled', () => {
    const ranked = rankArticlesForUser(articles, {
      selectedTopics: ['Technology', 'Science'],
      useReadingActivity: true,
      savedCategoryCounts: { Technology: 2 },
      readArticleIds: new Set(['3']),
    });
    expect(ranked.map((a) => a.id)).toEqual(['2', '3', '1']);
  });
});
