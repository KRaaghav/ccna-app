// Uplink AI proxy (Cloudflare Worker).
// - Holds the Anthropic API key as a secret (never in the app).
// - Builds every prompt server-side; the app only sends study data.
// - Enforces a per-install daily limit plus a global daily cap, using KV.

import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { chatSystem, explainSystem, generateSystem, hintSystem } from './prompts';

export interface Env {
  ANTHROPIC_API_KEY: string;
  RATE_LIMIT: KVNamespace;
  DAILY_LIMIT?: string; // per install, default 20
  GLOBAL_DAILY_LIMIT?: string; // whole app, default 2000 (protects your bill)
}

const MODEL = 'claude-haiku-5-5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Install-Id',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

// ---------- input validation ----------

const str = (max: number) => z.string().trim().min(1).max(max);

const ExplainBody = z.object({
  question: str(2000),
  options: z.array(z.string().max(400)).max(8),
  userAnswer: str(1500),
  correctAnswer: str(1500),
  explanation: z.string().max(2000),
  eli15: z.boolean().default(false),
});

const ChatBody = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: str(2000) }))
    .min(1)
    .max(10)
    .refine((m) => m.length > 0 && m[m.length - 1].role === 'user', 'last message must be from the user'),
  eli15: z.boolean().default(false),
});

const HintBody = z.object({ goal: str(3000), config: z.string().max(12000), eli15: z.boolean().default(false) });

const GenerateBody = z.object({
  topic: z.number().int().min(1).max(6),
  topicName: str(80),
  count: z.number().int().min(1).max(10),
});

const GeneratedQuestions = z.object({
  questions: z.array(
    z.object({
      subtopic: z.string(),
      type: z.enum(['single', 'multi']),
      question: z.string(),
      options: z.array(z.string()),
      answerIndexes: z.array(z.number().int()),
      explanation: z.string(),
      difficulty: z.number().int(),
    }),
  ),
});

// ---------- rate limiting ----------

const today = () => new Date().toISOString().slice(0, 10); // UTC day

/**
 * KV is eventually consistent, so limits are approximate (a burst of
 * parallel requests could slip one or two past) — fine for a free study app.
 */
async function takeQuota(env: Env, installId: string): Promise<{ ok: boolean; remaining: number }> {
  const perUser = Number(env.DAILY_LIMIT ?? 20);
  const global = Number(env.GLOBAL_DAILY_LIMIT ?? 2000);
  const day = today();
  const userKey = `u:${day}:${installId}`;
  const globalKey = `g:${day}`;
  const [u, g] = await Promise.all([env.RATE_LIMIT.get(userKey), env.RATE_LIMIT.get(globalKey)]);
  const used = Number(u ?? 0);
  const globalUsed = Number(g ?? 0);
  if (used >= perUser || globalUsed >= global) return { ok: false, remaining: 0 };
  const ttl = { expirationTtl: 60 * 60 * 48 };
  await Promise.all([
    env.RATE_LIMIT.put(userKey, String(used + 1), ttl),
    env.RATE_LIMIT.put(globalKey, String(globalUsed + 1), ttl),
  ]);
  return { ok: true, remaining: perUser - used - 1 };
}

// ---------- Claude ----------

const REFUSAL_TEXT = "I can't help with that one. Try asking about a CCNA or networking topic!";

function textOf(msg: Anthropic.Message): string {
  // Always check stop_reason before reading content: a refusal can arrive with empty content.
  if (msg.stop_reason === 'refusal') return REFUSAL_TEXT;
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
}

async function complete(client: Anthropic, system: string, messages: Anthropic.MessageParam[], maxTokens: number) {
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    // Low effort keeps tutoring replies fast and cheap; quality holds for short explanations.
    output_config: { effort: 'low' },
    system,
    messages,
  });
  return textOf(msg);
}

/** `spend` is called after the input validates, so bad requests don't use up the daily quota. */
async function handle(
  path: string,
  body: unknown,
  client: Anthropic,
  spend: () => Promise<void>,
): Promise<Record<string, unknown>> {
  switch (path) {
    case '/v1/explain': {
      const b = ExplainBody.parse(body);
      await spend();
      const content = [
        `Question: ${b.question}`,
        b.options.length ? `Options:\n${b.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join('\n')}` : '',
        `Student's answer: ${b.userAnswer}`,
        `Correct answer: ${b.correctAnswer}`,
        b.explanation ? `App's short explanation: ${b.explanation}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      return { text: await complete(client, explainSystem(b.eli15), [{ role: 'user', content }], 1024) };
    }
    case '/v1/chat': {
      const b = ChatBody.parse(body);
      await spend();
      return { text: await complete(client, chatSystem(b.eli15), b.messages, 1500) };
    }
    case '/v1/hint': {
      const b = HintBody.parse(body);
      await spend();
      const content = `Lab goal and remaining tasks:\n${b.goal}\n\nCurrent running-config:\n${b.config || '(empty)'}`;
      return { text: await complete(client, hintSystem(b.eli15), [{ role: 'user', content }], 600) };
    }
    case '/v1/generate': {
      const b = GenerateBody.parse(body);
      await spend();
      const msg = await client.messages.parse({
        model: MODEL,
        max_tokens: 8000,
        output_config: { effort: 'medium', format: zodOutputFormat(GeneratedQuestions) },
        system: generateSystem,
        messages: [
          {
            role: 'user',
            content: `Write ${b.count} questions for CCNA topic ${b.topic}: ${b.topicName}. Mix difficulties and subtopics across the topic.`,
          },
        ],
      });
      if (msg.stop_reason === 'refusal' || !msg.parsed_output) return { questions: [] };
      // Convert to the app's question format; the app validates again before saving.
      const questions = msg.parsed_output.questions
        .filter((q) => q.answerIndexes.length > 0 && q.answerIndexes.every((i) => i >= 0 && i < q.options.length))
        .map((q) => ({
          subtopic: q.subtopic,
          type: q.type === 'single' || q.answerIndexes.length === 1 ? 'single' : 'multi',
          question: q.question,
          options: q.options,
          answer: q.type === 'single' || q.answerIndexes.length === 1 ? q.answerIndexes[0] : [...new Set(q.answerIndexes)].sort(),
          explanation: q.explanation,
          difficulty: Math.min(3, Math.max(1, q.difficulty)),
        }));
      return { questions };
    }
    default:
      throw new NotFound();
  }
}

class NotFound extends Error {}
class LimitReached extends Error {}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/') return json({ ok: true, service: 'uplink-ai-proxy' });
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);

    const installId = request.headers.get('X-Install-Id') ?? '';
    if (!/^[0-9a-f]{32}$/.test(installId)) return json({ error: 'missing install id' }, 400);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'invalid JSON' }, 400);
    }

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 25_000 });
    let remaining = 0;
    try {
      const result = await handle(url.pathname, body, client, async () => {
        const quota = await takeQuota(env, installId);
        if (!quota.ok) throw new LimitReached();
        remaining = quota.remaining;
      });
      return json({ ...result, remaining });
    } catch (e) {
      if (e instanceof NotFound) return json({ error: 'not found' }, 404);
      if (e instanceof LimitReached) return json({ error: 'daily limit reached' }, 429);
      if (e instanceof z.ZodError) return json({ error: 'invalid request' }, 400);
      if (e instanceof Anthropic.RateLimitError) return json({ error: 'AI busy' }, 503);
      if (e instanceof Anthropic.APIError) {
        console.error('Anthropic error', e.status, e.message);
        return json({ error: 'AI unavailable' }, 502);
      }
      console.error('Unexpected error', e);
      return json({ error: 'server error' }, 500);
    }
  },
};
