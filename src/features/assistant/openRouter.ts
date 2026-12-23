import * as SecureStore from 'expo-secure-store';

const API_KEY_NAME = 'openrouter_api_key';
export const DEFAULT_ASSISTANT_MODEL = 'openrouter/free';

export type AssistantMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
  error?: { message?: string };
};

export async function saveOpenRouterApiKey(value: string) {
  const key = value.trim();
  if (!key) throw new Error('Enter an OpenRouter API key.');
  await SecureStore.setItemAsync(API_KEY_NAME, key);
}

export async function hasOpenRouterApiKey() {
  return Boolean(await SecureStore.getItemAsync(API_KEY_NAME));
}

export async function removeOpenRouterApiKey() {
  await SecureStore.deleteItemAsync(API_KEY_NAME);
}

export async function requestAssistantReply(messages: AssistantMessage[], model: string) {
  const apiKey = await SecureStore.getItemAsync(API_KEY_NAME);
  if (!apiKey) throw new Error('Add your OpenRouter API key to use the assistant.');

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'FocusFlow',
    },
    body: JSON.stringify({
      model: model.trim() || DEFAULT_ASSISTANT_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You are FocusFlow Assistant, a practical and supportive coach for planning, focus, habits, workouts, and general wellness. Give clear, concise, actionable answers. Do not claim to diagnose, prescribe, or replace professional medical advice. The user’s app records are private and are not available to you unless the user includes details in their message.',
        },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 900,
    }),
  });

  let payload: ChatCompletionResponse;
  try {
    payload = (await response.json()) as ChatCompletionResponse;
  } catch {
    throw new Error('OpenRouter returned an unreadable response. Try again.');
  }
  if (!response.ok) {
    throw new Error(payload.error?.message || `OpenRouter request failed (${response.status}).`);
  }

  const content = payload.choices?.[0]?.message?.content;
  const text = typeof content === 'string' ? content : content?.map((part) => part.text ?? '').join('');
  if (!text?.trim()) throw new Error('The selected model returned an empty reply. Try another model.');
  return text.trim();
}
