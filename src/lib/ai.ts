// Client for the AI proxy in backend/. The app never talks to Anthropic
// directly and never holds an API key: it sends structured data (question text,
// answers, config) to our backend, which builds the prompt and calls Claude.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateQuestion } from './questionImport';
import { Question, Topic, TOPICS } from './types';

/** Set in .env as EXPO_PUBLIC_AI_URL (not a secret — it's just the backend address). */
const BASE_URL = process.env.EXPO_PUBLIC_AI_URL?.replace(/\/$/, '') ?? '';

export type AiErrorKind = 'limit' | 'offline' | 'unavailable' | 'config';

export class AiError extends Error {
  constructor(
    public kind: AiErrorKind,
    message: string,
  ) {
    super(message);
  }
}

export const AI_MESSAGES: Record<AiErrorKind, string> = {
  limit: "You've used today's AI requests. They reset tomorrow — everything else in the app still works!",
  offline: "Can't reach the AI right now. Check your connection — the rest of the app works offline.",
  unavailable: 'The AI tutor is taking a break. Try again in a bit.',
  config: 'AI features are not set up yet (missing EXPO_PUBLIC_AI_URL). See the README.',
};

export const aiConfigured = () => BASE_URL.length > 0;

/**
 * A random ID made on this phone, used only so the backend can count the daily
 * request limit. It isn't linked to any name, email or account.
 */
async function installId(): Promise<string> {
  const KEY = 'uplink.installId';
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    id = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    await AsyncStorage.setItem(KEY, id);
  }
  return id;
}

async function call<T>(path: string, body: object): Promise<T & { remaining?: number }> {
  if (!aiConfigured()) throw new AiError('config', AI_MESSAGES.config);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/v1/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Install-Id': await installId() },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new AiError('offline', AI_MESSAGES.offline);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 429) throw new AiError('limit', AI_MESSAGES.limit);
  if (!res.ok) throw new AiError('unavailable', AI_MESSAGES.unavailable);
  try {
    return (await res.json()) as T & { remaining?: number };
  } catch {
    throw new AiError('unavailable', AI_MESSAGES.unavailable);
  }
}

export function aiErrorMessage(e: unknown): string {
  return e instanceof AiError ? e.message : AI_MESSAGES.unavailable;
}

// ---------- Endpoints ----------

export async function explainAnswer(p: {
  question: string;
  options: string[];
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  eli15: boolean;
}): Promise<string> {
  const r = await call<{ text: string }>('explain', p);
  return r.text;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function askTutor(messages: ChatMessage[], eli15: boolean): Promise<string> {
  // Only the last few turns are sent, to keep requests small.
  const r = await call<{ text: string }>('chat', { messages: messages.slice(-10), eli15 });
  return r.text;
}

export async function labHint(p: { goal: string; config: string; eli15: boolean }): Promise<string> {
  const r = await call<{ text: string }>('hint', p);
  return r.text;
}

/** Asks for new questions and keeps only the ones that pass validation. */
export async function generateQuestions(topic: Topic, count: number): Promise<Question[]> {
  const r = await call<{ questions: unknown[] }>('generate', { topic, topicName: TOPICS[topic].name, count });
  const stamp = Date.now().toString(36);
  return (r.questions ?? [])
    .map((q: any, i) => ({ ...q, id: `ai-${stamp}-${i}`, topic, source: 'ai' as const }))
    .filter((q) => validateQuestion(q).length === 0) as Question[];
}

// ---------- Fallback: open the question in Claude ----------
// When the backend isn't set up (or is down), the helper can still hand the
// question to Claude in the browser/app with the prompt pre-filled.

const CLAUDE_NEW_CHAT = 'https://claude.ai/new?q=';

export function claudeLink(prompt: string): string {
  return CLAUDE_NEW_CHAT + encodeURIComponent(prompt.slice(0, 3000));
}

export function explainPrompt(p: { question: string; options: string[]; userAnswer: string; correctAnswer: string; simple?: boolean }): string {
  const opts = p.options.length ? `\nOptions:\n${p.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join('\n')}` : '';
  return [
    'I’m studying for the Cisco CCNA 200-301 exam. Please explain this practice question to me' +
      (p.simple ? ' in simple words, like I’m 15, with an everyday analogy.' : ' clearly and briefly.'),
    `Question: ${p.question}${opts}`,
    `My answer: ${p.userAnswer}`,
    `Correct answer: ${p.correctAnswer}`,
    'Explain why the correct answer is right, why my answer was wrong (if it was), and one tip to remember it for the exam.',
  ].join('\n\n');
}

export function tutorPrompt(question: string, simple: boolean): string {
  return `I’m studying for the Cisco CCNA 200-301 exam.${simple ? ' Please explain in simple words, like I’m 15.' : ''}\n\n${question}`;
}
