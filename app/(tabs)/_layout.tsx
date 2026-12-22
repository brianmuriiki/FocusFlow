import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useAppTheme } from '@/src/features/settings/appTheme';

const green = '#16856A';
const icons: Record<string, string> = { index: '⌂', tasks: '☑', news: '◉', health: '♡', fitness: '↗', profile: '◎' };

export default function TabLayout() {
  const { isDark } = useAppTheme();
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: isDark ? '#58C69A' : green, tabBarInactiveTintColor: '#89958F', tabBarStyle: { height: 66, paddingTop: 8, paddingBottom: 8, borderTopColor: isDark ? '#2D3A33' : '#E7ECE9', backgroundColor: isDark ? '#1B2520' : '#FFFFFF' }, tabBarLabelStyle: { fontSize: 10, fontWeight: '600' } }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 21 }}>{icons.index}</Text> }} />
    <Tabs.Screen name="tasks" options={{ title: 'Tasks', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 19 }}>{icons.tasks}</Text> }} />
    <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 19 }}>{icons.news}</Text> }} />
    <Tabs.Screen name="health" options={{ title: 'Health', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 21 }}>{icons.health}</Text> }} />
    <Tabs.Screen name="fitness" options={{ title: 'Fitness', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>{icons.fitness}</Text> }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>{icons.profile}</Text> }} />
  </Tabs>;
}
