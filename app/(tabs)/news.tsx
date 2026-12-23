import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Article,
  listAllCachedNews,
  listNews,
  listReadArticleIds,
  markArticleRead,
  NEWS_CATEGORIES,
  NewsCategory,
  refreshNews,
  toggleSaved,
} from '@/src/features/news/newsRepository';
import { BrandLockup } from '@/src/components/common/AppUI';
import { rankArticlesForUser } from '@/src/features/news/newsPersonalization';
import { getPreferences, saveNewsCategories, updatePreference } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';

type FeedFilter = 'For you' | 'Saved' | NewsCategory;

export default function NewsScreen() {
  const c = useThemeColors();
  const [selectedTopics, setSelectedTopics] = useState<NewsCategory[]>(['Technology']);
  const [activityPersonalization, setActivityPersonalization] = useState(false);
  const [filter, setFilter] = useState<FeedFilter>('For you');
  const [articles, setArticles] = useState<Article[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);

  const filters = useMemo(() => ['For you', 'Saved', ...selectedTopics] as FeedFilter[], [selectedTopics]);

  useEffect(() => {
    void getPreferences()
      .then((prefs) => {
        const topics = prefs.newsCategories.filter((v): v is NewsCategory =>
          NEWS_CATEGORIES.includes(v as NewsCategory)
        );
        const next = topics.length ? topics : (['Technology'] as NewsCategory[]);
        setSelectedTopics(next);
        setActivityPersonalization(prefs.activityPersonalization);
      })
      .catch(() => undefined);
  }, []);

  const reload = useCallback(async () => {
    try {
      const reads = await listReadArticleIds();
      setReadIds(reads);
      if (filter === 'For you') {
        const [all, saved] = await Promise.all([listAllCachedNews(search), listNews('Saved', '')]);
        const savedCategoryCounts: Record<string, number> = {};
        for (const item of saved) {
          savedCategoryCounts[item.category] = (savedCategoryCounts[item.category] ?? 0) + 1;
        }
        setArticles(
          rankArticlesForUser(all, {
            selectedTopics,
            useReadingActivity: activityPersonalization,
            savedCategoryCounts,
            readArticleIds: reads,
          })
        );
      } else {
        setArticles(await listNews(filter, search));
      }
    } catch {
      setMessage('Cached news could not be opened.');
    }
  }, [filter, search, selectedTopics, activityPersonalization]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const refresh = async () => {
    if (filter === 'Saved') {
      await reload();
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      if (filter === 'For you') {
        const target = selectedTopics[0] ?? 'Technology';
        const count = await refreshNews(target);
        await reload();
        setMessage(`Updated ${target} · ${count} stories cached locally.`);
      } else {
        const count = await refreshNews(filter);
        await reload();
        setMessage(`Updated · ${count} stories from the selected RSS source.`);
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `${error.message} Showing cached stories.`
          : 'Could not reach the RSS source. Showing cached stories.'
      );
      await reload();
    } finally {
      setLoading(false);
    }
  };

  const openArticle = async (item: Article) => {
    await markArticleRead(item.id);
    setReadIds((prev) => new Set([...prev, item.id]));
    try {
      await Linking.openURL(item.url);
    } catch {
      Alert.alert('Could not open article', 'Try again when the publisher site is available.');
    }
  };

  const save = async (item: Article) => {
    await toggleSaved(item);
    await reload();
  };

  const toggleTopic = async (topic: NewsCategory) => {
    const next = selectedTopics.includes(topic)
      ? selectedTopics.filter((t) => t !== topic)
      : [...selectedTopics, topic];
    if (next.length === 0) {
      Alert.alert('Choose a topic', 'Keep at least one topic selected.');
      return;
    }
    setSelectedTopics(next);
    if (filter !== 'Saved' && filter !== 'For you' && !next.includes(filter)) setFilter('For you');
    try {
      await saveNewsCategories(next);
    } catch {
      /* keep local selection */
    }
  };

  const toggleActivityPersonalization = async (value: boolean) => {
    setActivityPersonalization(value);
    try {
      await updatePreference('news_activity_personalization', value ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  return (
    <View style={[styles.page, { backgroundColor: c.bg }]}>
      <View style={styles.top}>
        <BrandLockup style={styles.brand} />
        <Text style={[styles.label, { color: c.accentText }]}>YOUR READING SPACE</Text>
        <Text style={[styles.title, { color: c.text }]}>News</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          RSS headlines fetched on your device. Personalization uses only your chosen topics (never health records).
        </Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search cached headlines"
          placeholderTextColor={c.textMuted}
          style={[styles.search, { borderColor: c.border, backgroundColor: c.surface, color: c.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((value) => {
          const active = filter === value;
          return (
            <Pressable
              key={value}
              onPress={() => {
                setFilter(value);
                setMessage('');
              }}
              style={[
                styles.filter,
                { backgroundColor: active ? c.accentSoft : c.surface, borderColor: active ? c.accentSoft : c.border },
              ]}
            >
              <Text style={[styles.filterText, { color: active ? c.accentText : c.textMuted, fontWeight: active ? '700' : '500' }]}>
                {value}
              </Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setEditing((v) => !v)} style={styles.editTopics}>
          <Text style={[styles.editTopicsText, { color: c.accentText }]}>{editing ? 'Done' : 'Preferences'}</Text>
        </Pressable>
      </ScrollView>

      {editing ? (
        <View style={[styles.topicPanel, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.topicPanelTitle, { color: c.text }]}>Topics shown in your feed</Text>
          <View style={styles.topicGrid}>
            {NEWS_CATEGORIES.map((topic) => {
              const active = selectedTopics.includes(topic);
              return (
                <Pressable
                  key={topic}
                  onPress={() => void toggleTopic(topic)}
                  style={[styles.topic, { backgroundColor: active ? c.accentSoft : c.bg }]}
                >
                  <Text style={[styles.topicText, { color: active ? c.accentText : c.textMuted, fontWeight: active ? '700' : '500' }]}>
                    {active ? '✓ ' : ''}{topic}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.prefRow, { borderTopColor: c.border }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.prefTitle, { color: c.text }]}>Use saved & read history</Text>
              <Text style={[styles.prefDesc, { color: c.textMuted }]}>
                Boost topics you save and push already-read stories lower in “For you”.
              </Text>
            </View>
            <Switch value={activityPersonalization} onValueChange={(v) => void toggleActivityPersonalization(v)} />
          </View>
        </View>
      ) : null}

      <View style={styles.feedHead}>
        <Text style={[styles.feedTitle, { color: c.text }]}>{filter}</Text>
        <Pressable onPress={() => void refresh()} disabled={loading || filter === 'Saved'} style={styles.refresh}>
          {loading ? (
            <ActivityIndicator size="small" color={c.accent} />
          ) : (
            <Text style={[styles.refreshText, { color: c.accentText }]}>
              {filter === 'Saved' ? 'Saved offline' : '↻ Refresh feed'}
            </Text>
          )}
        </Pressable>
      </View>

      {message ? <Text style={[styles.message, { color: c.textSecondary }]}>{message}</Text> : null}

      <ScrollView contentContainerStyle={styles.articles}>
        {articles.length ? (
          articles.map((item) => {
            const isRead = readIds.has(item.id);
            return (
              <View key={item.id} style={[styles.article, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Text style={[styles.source, { color: c.accentText }]}>
                  {item.publisher} · {item.category}
                  {isRead ? ' · Read' : ''}
                </Text>
                <Text style={[styles.articleTitle, { color: c.text }]}>{item.title}</Text>
                {item.excerpt ? (
                  <Text style={[styles.excerpt, { color: c.textSecondary }]} numberOfLines={4}>
                    {item.excerpt}
                  </Text>
                ) : null}
                <Text style={[styles.date, { color: c.textMuted }]}>
                  {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : 'Publication date unavailable'}
                </Text>
                <View style={styles.actions}>
                  <Pressable onPress={() => void openArticle(item)} style={[styles.open, { backgroundColor: c.accent }]}>
                    <Text style={styles.openText}>Open publisher ↗</Text>
                  </Pressable>
                  <Pressable onPress={() => void save(item)} style={styles.save}>
                    <Text style={[styles.saveText, { color: c.accentText }]}>{item.saved ? 'Saved ✓' : 'Save'}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void Share.share({ message: `${item.title}\n${item.url}` })}
                    style={styles.share}
                  >
                    <Text style={[styles.shareText, { color: c.textMuted }]}>Share</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: c.text }]}>
              {filter === 'Saved' ? 'No saved stories yet' : 'No cached headlines here yet'}
            </Text>
            <Text style={[styles.emptyText, { color: c.textMuted }]}>
              {filter === 'Saved'
                ? 'Save an article to keep it available offline.'
                : 'Refresh this feed to fetch headlines. Previously fetched stories stay available offline.'}
            </Text>
          </View>
        )}
      </ScrollView>

      <Text style={[styles.footer, { color: c.textMuted }]}>
        Headlines and short feed excerpts belong to their publishers. FocusFlow does not fabricate AI summaries.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14 },
  brand: { marginBottom: 16 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  title: { fontSize: 29, fontWeight: '700', marginTop: 4 },
  subtitle: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  search: { borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 10, fontSize: 12 },
  filters: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10, gap: 6, alignItems: 'center' },
  filter: { borderWidth: 1, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10 },
  filterText: { fontSize: 11 },
  editTopics: { paddingVertical: 7, paddingHorizontal: 10 },
  editTopicsText: { fontSize: 11, fontWeight: '700' },
  topicPanel: { marginHorizontal: 18, marginBottom: 8, borderRadius: 13, borderWidth: 1, padding: 12 },
  topicPanelTitle: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  topic: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 },
  topicText: { fontSize: 10 },
  prefRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  prefTitle: { fontSize: 12, fontWeight: '600' },
  prefDesc: { fontSize: 10, marginTop: 2, lineHeight: 14 },
  feedHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 4 },
  feedTitle: { fontSize: 15, fontWeight: '700' },
  refresh: { minWidth: 95, alignItems: 'flex-end' },
  refreshText: { fontSize: 12, fontWeight: '700' },
  message: { fontSize: 11, paddingHorizontal: 18, marginTop: 4 },
  articles: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  article: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12 },
  source: { fontSize: 10, fontWeight: '700' },
  articleTitle: { fontSize: 14, fontWeight: '700', lineHeight: 20, marginTop: 5 },
  excerpt: { fontSize: 12, lineHeight: 17, marginTop: 5 },
  date: { fontSize: 10, marginTop: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 10 },
  open: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  openText: { color: 'white', fontWeight: '700', fontSize: 11 },
  save: { paddingVertical: 5, paddingHorizontal: 3 },
  saveText: { fontSize: 11, fontWeight: '700' },
  share: { paddingVertical: 5, paddingHorizontal: 3 },
  shareText: { fontSize: 11, fontWeight: '600' },
  empty: { padding: 26, alignItems: 'center' },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  emptyText: { fontSize: 12, textAlign: 'center', lineHeight: 17, marginTop: 5 },
  footer: { fontSize: 10, lineHeight: 14, textAlign: 'center', paddingHorizontal: 18, paddingVertical: 8 },
});
