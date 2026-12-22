export type ParsedArticle = { id: string; url: string; title: string; excerpt: string; publisher: string; category: string; publishedAt: string | null };
const clean = (value: string) => value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/\s+/g, ' ').trim();
function tag(block: string, name: string) { const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i')); return match ? clean(match[1]) : ''; }
function link(block: string) { const atom = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i); return atom?.[1] ?? tag(block, 'link'); }
export function parseRssItems(xml: string, category: string, defaultPublisher: string): ParsedArticle[] {
  return [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(([, , block]) => {
    const url = link(block); const title = tag(block, 'title'); const excerpt = tag(block, 'description') || tag(block, 'summary'); const date = tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated');
    const publisher = tag(block, 'source') || defaultPublisher; const publishedAt = date && Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : null;
    if (!/^https?:\/\//i.test(url) || !title) return null;
    return { id: url, url, title, excerpt: excerpt.slice(0, 420), publisher, category, publishedAt };
  }).filter((item): item is ParsedArticle => item !== null);
}
