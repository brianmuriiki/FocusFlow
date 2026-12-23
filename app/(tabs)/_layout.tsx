import { Slot, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/src/features/settings/appTheme';

const green = '#16856A';
const symbols = {
  index: { ios: 'house.fill', android: 'home_filled', web: 'home_filled' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  news: { ios: 'newspaper.fill', android: 'newspaper', web: 'newspaper' },
  health: { ios: 'heart.text.square.fill', android: 'monitor_heart', web: 'monitor_heart' },
  fitness: { ios: 'figure.run', android: 'fitness_center', web: 'fitness_center' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
} as const;

export default function TabLayout() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  if (Platform.OS === 'web') return <View style={{ flex: 1, backgroundColor: '#08120F' }}><Slot /></View>;
  const bg = isDark ? '#111814' : '#F5F8F6';
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: bg }}>
      <Tabs screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? '#58C69A' : green,
        tabBarInactiveTintColor: isDark ? '#8F9C94' : '#66736C',
        tabBarStyle: {
          height: 58 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(8, insets.bottom),
          borderTopWidth: 1,
          borderTopColor: isDark ? '#2D3A33' : '#E7ECE9',
          backgroundColor: isDark ? '#1B2520' : '#FFFFFF',
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.1 },
      }}>
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <SymbolView name={symbols.index} size={22} tintColor={color} /> }} />
        <Tabs.Screen name="tasks" options={{ title: 'Tasks', tabBarIcon: ({ color }) => <SymbolView name={symbols.tasks} size={22} tintColor={color} /> }} />
        <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: ({ color }) => <SymbolView name={symbols.news} size={22} tintColor={color} /> }} />
        <Tabs.Screen name="health" options={{ title: 'Health', tabBarIcon: ({ color }) => <SymbolView name={symbols.health} size={22} tintColor={color} /> }} />
        <Tabs.Screen name="fitness" options={{ title: 'Fitness', tabBarIcon: ({ color }) => <SymbolView name={symbols.fitness} size={22} tintColor={color} /> }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <SymbolView name={symbols.profile} size={22} tintColor={color} /> }} />
      </Tabs>
    </SafeAreaView>
  );
}
