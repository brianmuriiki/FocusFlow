import { parseRssItems } from './rssParser';

describe('RSS feed normalization', () => {
  it('keeps publisher links and strips markup from feed descriptions', () => {
    const parsed = parseRssItems('<rss><channel><item><title><![CDATA[Example &amp; story]]></title><link>https://publisher.test/story</link><description><![CDATA[<p>Short <b>feed</b> excerpt.</p>]]></description><pubDate>Mon, 05 Jan 2026 12:00:00 GMT</pubDate></item></channel></rss>', 'Technology', 'Test Publisher');
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ title: 'Example & story', url: 'https://publisher.test/story', excerpt: 'Short feed excerpt.', publisher: 'Test Publisher', category: 'Technology' });
    expect(parsed[0].publishedAt).toBe('2026-01-05T12:00:00.000Z');
  });
  it('drops entries without a valid original link', () => {
    expect(parseRssItems('<rss><item><title>Broken entry</title><link>javascript:alert(1)</link></item></rss>', 'Technology', 'Publisher')).toHaveLength(0);
  });
});
