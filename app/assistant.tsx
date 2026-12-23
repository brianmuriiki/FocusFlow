import { useState } from 'react';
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
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AssistantMessage, requestAssistantReply } from '@/src/features/assistant/openRouter';

const SUGGESTIONS = [
  'Help me plan a focused day',
  'Make a simple weekly habit plan',
  'Suggest a beginner workout',
];

export default function AssistantScreen() {
  const c = useThemeColors();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (suggestion?: string) => {
    const text = (suggestion ?? input).trim();
    if (!text || busy) return;
    const nextMessages: AssistantMessage[] = [...messages, { role: 'user' as const, content: text }].slice(-12);
    setInput('');
    setMessages(nextMessages);
    setBusy(true);
    try {
      const reply = await requestAssistantReply(nextMessages);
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
        </View>

        <View style={[styles.privacyNote, { backgroundColor: c.infoSoft }]}>
          <Text style={[styles.privacyText, { color: c.info }]}>FocusFlow provides this assistant for everyone. Only the conversation shown here is sent to our AI service; your app records are never attached.</Text>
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
  helper: { fontSize: 13, lineHeight: 19 },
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
