type ChatMessage = { role: 'user' | 'assistant'; content: string };

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_TOTAL_LENGTH = 10000;
const REQUESTS_PER_WINDOW = 12;
const WINDOW_MS = 60_000;

// Best-effort per-instance throttle. Configure a provider-level budget and rate
// limit as well: serverless instances do not share this in-memory map.
const requestWindows = new Map<string, { startedAt: number; count: number }>();

function clientKey(request: Request) {
  return request.headers.get('cf-connecting-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
}

function allowed(request: Request) {
  const now = Date.now();
  const key = clientKey(request);
  const current = requestWindows.get(key);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    if (requestWindows.size > 2000) {
      for (const [entryKey, value] of requestWindows) {
        if (now - value.startedAt >= WINDOW_MS) requestWindows.delete(entryKey);
      }
    }
    return true;
  }
  if (current.count >= REQUESTS_PER_WINDOW) return false;
  current.count += 1;
  return true;
}

function validateMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) return null;
  let totalLength = 0;
  const messages: ChatMessage[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    const clean = content.trim();
    if (!clean || clean.length > MAX_MESSAGE_LENGTH) return null;
    totalLength += clean.length;
    if (totalLength > MAX_TOTAL_LENGTH) return null;
    messages.push({ role, content: clean });
  }
  if (messages[messages.length - 1]?.role !== 'user') return null;
  return messages;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return Response.json({ error: 'The FocusFlow AI service is being configured. Please try again later.' }, { status: 503 });
  }
  if (!allowed(request)) {
    return Response.json(
      { error: 'You have sent several messages quickly. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'The message could not be read.' }, { status: 400 });
  }
  const messages = validateMessages((body as { messages?: unknown } | null)?.messages);
  if (!messages) {
    return Response.json({ error: 'Please send a valid message and keep the conversation within the message limits.' }, { status: 400 });
  }

  try {
    const upstream = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'FocusFlow',
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          {
            role: 'system',
            content:
              'You are FocusFlow Assistant, a practical and supportive coach for planning, focus, habits, workouts, and general wellness. Give clear, concise, actionable answers. Do not claim to diagnose, prescribe, or replace professional medical advice. The user’s app records are private and are not available to you unless the user includes details in their message.',
          },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 700,
      }),
    });

    const payload = await upstream.json() as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
      error?: { message?: string };
    };
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : upstream.status === 402 ? 503 : 502;
      return Response.json(
        { error: upstream.status === 402 ? 'The shared AI service has reached its current usage limit. Please try again later.' : 'The assistant is temporarily unavailable. Please try again shortly.' },
        { status }
      );
    }

    const content = payload.choices?.[0]?.message?.content;
    const reply = typeof content === 'string' ? content : content?.map((part) => part.text ?? '').join('');
    if (!reply?.trim()) return Response.json({ error: 'The assistant returned an empty reply. Please try again.' }, { status: 502 });
    return Response.json({ reply: reply.trim() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'The assistant is temporarily unavailable. Please try again shortly.' }, { status: 502 });
  }
}
