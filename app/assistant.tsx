import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton, AppCard } from '@/src/components/common/AppUI';
import { useThemeColors } from '@/src/features/settings/appTheme';
import {
  AssistantMessage,
  DEFAULT_ASSISTANT_MODEL,
  hasOpenRouterApiKey,
  removeOpenRouterApiKey,
  requestAssistantReply,
  saveOpenRouterApiKey,
} from '@/src/features/assistant/openRouter';

const SUGGESTIONS = [
  'Help me plan a focused day',
  'Make a simple weekly habit plan',
  'Suggest a beginner workout',
];

export default function AssistantScreen() {
  const c = useThemeColors();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(DEFAULT_ASSISTANT_MODEL);
  const [configured, setConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const refreshKeyState = useCallback(async () => {
    try {
      setConfigured(await hasOpenRouterApiKey());
    } catch {
      setConfigured(false);
    }
  }, []);

  useEffect(() => {
    void refreshKeyState();
  }, [refreshKeyState]);

  const saveKey = async () => {
    try {
      await saveOpenRouterApiKey(apiKey);
      setApiKey('');
      setConfigured(true);
      setShowSettings(false);
      Alert.alert('Key saved', 'Your OpenRouter key is stored securely on this device.');
    } catch (error) {
      Alert.alert('Could not save key', error instanceof Error ? error.message : 'Secure storage is unavailable.');
    }
  };

  const forgetKey = () => {
    Alert.alert('Remove OpenRouter key?', 'You will need to add it again before sending another message.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove key',
        style: 'destructive',
        onPress: async () => {
          await removeOpenRouterApiKey();
          setConfigured(false);
          setMessages([]);
        },
      },
    ]);
  };

  const send = async (suggestion?: string) => {
    const text = (suggestion ?? input).trim();
    if (!text || busy) return;
    if (!configured) {
      setShowSettings(true);
      Alert.alert('Set up your assistant', 'Add your OpenRouter API key before sending a message.');
      return;
    }
    const nextMessages: AssistantMessage[] = [...messages, { role: 'user', content: text }];
    setInput('');
    setMessages(nextMessages);
    setBusy(true);
    try {
      const reply = await requestAssistantReply(nextMessages, model);
      setMessages([...nextMessages, { role: 'assistant', content: reply }]);
    } catch (error) {
      setMessages(messages);
      setInput(text);
      Alert.alert('Assistant could not reply', error instanceof Error ? error.message : 'Check your connection and API key.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.page, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 92 : 0}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heading}>
          <View style={[styles.avatar, { backgroundColor: c.accentSoft }]}><Text style={{ fontSize: 24 }}>✦</Text></View>
          <View style={styles.headingText}>
            <Text style={[styles.title, { color: c.text }]}>FocusFlow Assistant</Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>Your AI partner for focus, habits, and wellness</Text>
          </View>
          <Pressable onPress={() => setShowSettings((value) => !value)} style={[styles.settingsButton, { borderColor: c.border }]}>
            <Text style={{ color: c.accentText, fontWeight: '700' }}>{showSettings ? 'Close' : 'Key'}</Text>
          </Pressable>
        </View>

        {showSettings || !configured ? (
          <AppCard style={styles.setupCard}>
            <Text style={[styles.cardTitle, { color: c.text }]}>Connect OpenRouter</Text>
            <Text style={[styles.helper, { color: c.textMuted }]}>Create an API key at openrouter.ai, then add it here. You control its model access and spending limits.</Text>
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="sk-or-v1-…"
              placeholderTextColor={c.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <Text style={[styles.helper, { color: c.textMuted, marginTop: 10 }]}>Model ID (default: openrouter/free)</Text>
            <TextInput
              value={model}
              onChangeText={setModel}
              placeholder={DEFAULT_ASSISTANT_MODEL}
              placeholderTextColor={c.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <View style={styles.buttonRow}>
              <AppButton label="Save key securely" onPress={() => void saveKey()} disabled={!apiKey.trim()} style={{ flex: 1 }} />
              {configured ? <AppButton label="Remove key" variant="danger" onPress={forgetKey} /> : null}
            </View>
            <Text style={[styles.helper, { color: c.textMuted, marginTop: 9 }]}>Your key is stored in Android secure storage. Messages are sent to OpenRouter using your key and may incur charges based on your account and selected model.</Text>
          </AppCard>
        ) : null}

        <View style={[styles.privacyNote, { backgroundColor: c.infoSoft }]}>
          <Text style={[styles.privacyText, { color: c.info }]}>Your FocusFlow records are not shared automatically. Only the conversation shown here is sent to OpenRouter.</Text>
        </View>

        {messages.length === 0 ? (
          <View style={styles.welcome}>
            <Text style={[styles.welcomeTitle, { color: c.text }]}>What would you like help with?</Text>
            <Text style={[styles.helper, { color: c.textMuted }]}>Ask for a plan, a fresh perspective, or a small next step.</Text>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map((item) => (
                <Pressable key={item} onPress={() => void send(item)} style={[styles.suggestion, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <Text style={[styles.suggestionText, { color: c.accentText }]}>{item}  ›</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.messages}>
            {messages.map((message, index) => {
              const isUser = message.role === 'user';
              return (
                <View key={`${index}-${message.role}`} style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble, { backgroundColor: isUser ? c.accent : c.surface, borderColor: c.border }]}>
                  <Text style={[styles.messageText, { color: isUser ? '#FFFFFF' : c.text }]}>{message.content}</Text>
                </View>
              );
            })}
            {busy ? <Text style={[styles.thinking, { color: c.textMuted }]}>Assistant is thinking…</Text> : null}
          </View>
        )}
        <Text style={[styles.disclaimer, { color: c.textMuted }]}>AI responses can be inaccurate. For health concerns, consult a qualified professional.</Text>
      </ScrollView>

      <View style={[styles.composer, { borderTopColor: c.border, backgroundColor: c.surface }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Message your assistant…"
          placeholderTextColor={c.textMuted}
          multiline
          maxLength={4000}
          editable={!busy}
          onSubmitEditing={() => void send()}
          style={[styles.composerInput, { color: c.text, backgroundColor: c.bg, borderColor: c.border }]}
        />
        <Pressable disabled={!input.trim() || busy} onPress={() => void send()} style={[styles.sendButton, { backgroundColor: c.accent, opacity: !input.trim() || busy ? 0.5 : 1 }]}>
          <Text style={styles.sendText}>{busy ? '…' : 'Send'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 860, alignSelf: 'center', padding: 20, paddingBottom: 24 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 18 },
  avatar: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  headingText: { flex: 1 },
  title: { fontSize: 21, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 3 },
  settingsButton: { borderWidth: 1, borderRadius: 11, paddingVertical: 8, paddingHorizontal: 12 },
  setupCard: { marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  helper: { fontSize: 13, lineHeight: 19 },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, marginTop: 8, fontSize: 14 },
  buttonRow: { flexDirection: 'row', gap: 9, alignItems: 'center', marginTop: 10 },
  privacyNote: { borderRadius: 12, padding: 12, marginBottom: 20 },
  privacyText: { fontSize: 12, lineHeight: 18, fontWeight: '600' },
  welcome: { paddingTop: 12 },
  welcomeTitle: { fontSize: 18, fontWeight: '800', marginBottom: 5 },
  suggestions: { gap: 9, marginTop: 16 },
  suggestion: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 12 },
  suggestionText: { fontSize: 14, fontWeight: '600' },
  messages: { gap: 11 },
  messageBubble: { maxWidth: '90%', borderRadius: 16, borderWidth: 1, padding: 12 },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  assistantBubble: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  messageText: { fontSize: 14, lineHeight: 21 },
  thinking: { fontSize: 13, fontStyle: 'italic', paddingHorizontal: 4 },
  disclaimer: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 22, paddingHorizontal: 10 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 9, borderTopWidth: 1, paddingHorizontal: 12, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 24 : 12 },
  composerInput: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 10, fontSize: 14 },
  sendButton: { minWidth: 58, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  sendText: { color: '#FFFFFF', fontWeight: '800' },
});
