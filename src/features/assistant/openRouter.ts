import Constants from 'expo-constants';

export type AssistantMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type AssistantResponse = { reply?: string; error?: string };

const configuredUrl = Constants.expoConfig?.extra?.aiServiceUrl;
const API_BASE_URL = typeof configuredUrl === 'string' ? configuredUrl.replace(/\/$/, '') : '';

export async function requestAssistantReply(messages: AssistantMessage[]) {
  if (!API_BASE_URL) {
    throw new Error('The FocusFlow AI service is not configured yet. Please try again later.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new Error('Could not reach the FocusFlow AI service. Check your connection and try again.');
  }

  let payload: AssistantResponse;
  try {
    payload = (await response.json()) as AssistantResponse;
  } catch {
    throw new Error('The FocusFlow AI service returned an unreadable response. Try again.');
  }
  if (!response.ok) throw new Error(payload.error || `Assistant request failed (${response.status}).`);
  if (!payload.reply?.trim()) throw new Error('The assistant returned an empty reply. Try again.');
  return payload.reply.trim();
}
