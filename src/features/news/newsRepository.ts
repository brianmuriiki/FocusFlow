import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { parseRssItems } from './rssParser';

export const NEWS_CATEGORIES = ['Technology', 'Artificial Intelligence', 'Software Development', 'Business', 'Education', 'Science', 'Fitness', 'Health', 'Nutrition', 'Finance', 'Productivity', 'Sports'] as const;
export type NewsCategory = typeof NEWS_CATEGORIES[number];
export type Article = { id: string; url: string; title: string; excerpt: string; publisher: string; category: string; publishedAt: string | null; saved: boolean };
const feeds: Record<NewsCategory, { url: string; publisher: string }> = {
  Technology: { url: 'https://feeds.arstechnica.com/arstechnica/index', publisher: 'Ars Technica' },
  'Artificial Intelligence': { url: 'https://news.google.com/rss/search?q=artificial+intelligence&hl=en-US&gl=US&ceid=US:en', publisher: 'Google News' },
  'Software Development': { url: 'https://hnrss.org/frontpage', publisher: 'Hacker News' },
  Business: { url: 'https://www.theguardian.com/business/rss', publisher: 'The Guardian' },
  Education: { url: 'https://www.sciencedaily.com/rss/education_learning.xml', publisher: 'ScienceDaily' },
  Science: { url: 'https://www.sciencedaily.com/rss/top/science.xml', publisher: 'ScienceDaily' },
  Fitness: { url: 'https://feeds.bbci.co.uk/sport/rss.xml', publisher: 'BBC Sport' },
  Health: { url: 'https://www.sciencedaily.com/rss/health_medicine.xml', publisher: 'ScienceDaily' },
  Nutrition: { url: 'https://www.sciencedaily.com/rss/health_medicine/nutrition.xml', publisher: 'ScienceDaily' },
  Finance: { url: 'https://www.theguardian.com/business/finance/rss', publisher: 'The Guardian' },
  Productivity: { url: 'https://feeds.arstechnica.com/arstechnica/index', publisher: 'Ars Technica' },
  Sports: { url: 'https://feeds.bbci.co.uk/sport/rss.xml', publisher: 'BBC Sport' },
};
export async function refreshNews(category: NewsCategory) {
  const feed = feeds[category];
  const response = await fetch(feed.url, { headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } });
  if (!response.ok) throw new Error(`News source returned ${response.status}.`);
  const xml = await response.text(); const articles = parseRssItems(xml, category, feed.publisher);
  if (articles.length === 0) throw new Error('This feed did not return readable articles. Cached stories are still available.');
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    for (const article of articles) await db.runAsync('INSERT INTO news_articles(id,url,title,excerpt,publisher,category,published_at,fetched_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title=excluded.title,excerpt=excluded.excerpt,publisher=excluded.publisher,category=excluded.category,published_at=excluded.published_at,fetched_at=excluded.fetched_at', article.id, article.url, article.title, article.excerpt, article.publisher, article.category, article.publishedAt, new Date().toISOString());
  });
  return articles.length;
}
export async function listNews(category: NewsCategory | 'Saved', search = ''): Promise<Article[]> {
  const db = await initializeLocalDatabase(); const term = `%${search.trim()}%`;
  const rows = await db.getAllAsync<{ id: string; url: string; title: string; excerpt: string; publisher: string; category: string; published_at: string | null; saved: number }>(
    `SELECT id,url,title,excerpt,publisher,category,published_at,saved FROM news_articles
     WHERE (?='Saved' AND saved=1 OR ?<>'Saved' AND (?='All' OR category=?)) AND (title LIKE ? OR excerpt LIKE ?)
     ORDER BY COALESCE(published_at,fetched_at) DESC LIMIT 100`, category, category, category, category, term, term
  );
  return rows.map((r) => ({ id: r.id, url: r.url, title: r.title, excerpt: r.excerpt, publisher: r.publisher, category: r.category, publishedAt: r.published_at, saved: r.saved === 1 }));
}
export async function toggleSaved(article: Article) { const db = await initializeLocalDatabase(); await db.runAsync('UPDATE news_articles SET saved=? WHERE id=?', article.saved ? 0 : 1, article.id); }
export async function markArticleRead(id: string) { const db = await initializeLocalDatabase(); await db.runAsync('INSERT INTO news_reads(article_id,read_at) VALUES(?,?) ON CONFLICT(article_id) DO UPDATE SET read_at=excluded.read_at', id, new Date().toISOString()); }
export async function listReadArticleIds(): Promise<Set<string>> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ article_id: string }>('SELECT article_id FROM news_reads');
  return new Set(rows.map((row) => row.article_id));
}
export async function listAllCachedNews(search = ''): Promise<Article[]> {
  const db = await initializeLocalDatabase();
  const term = `%${search.trim()}%`;
  const rows = await db.getAllAsync<{ id: string; url: string; title: string; excerpt: string; publisher: string; category: string; published_at: string | null; saved: number }>(
    'SELECT id,url,title,excerpt,publisher,category,published_at,saved FROM news_articles WHERE (title LIKE ? OR excerpt LIKE ?) ORDER BY COALESCE(published_at,fetched_at) DESC LIMIT 150',
    term,
    term
  );
  return rows.map((r) => ({ id: r.id, url: r.url, title: r.title, excerpt: r.excerpt, publisher: r.publisher, category: r.category, publishedAt: r.published_at, saved: r.saved === 1 }));
}
export async function clearReadingHistory() { const db = await initializeLocalDatabase(); await db.runAsync('DELETE FROM news_reads'); }
