// Validates question JSON (bundled or imported) and reports friendly errors.

import { Question, QuestionType } from './types';

const TYPES: QuestionType[] = ['single', 'multi', 'order', 'match', 'fill'];

const isIndex = (v: unknown, len: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < len;

/** Returns a list of problems with one question; empty list = valid. */
export function validateQuestion(raw: any): string[] {
  const errs: string[] = [];
  const where = raw && typeof raw.id === 'string' ? raw.id : '(no id)';
  const err = (m: string) => errs.push(`${where}: ${m}`);
  if (!raw || typeof raw !== 'object') return ['Each question must be an object'];
  if (typeof raw.id !== 'string' || !raw.id.trim()) err('missing "id"');
  if (![1, 2, 3, 4, 5, 6].includes(raw.topic)) err('"topic" must be a number 1-6');
  if (typeof raw.subtopic !== 'string') err('missing "subtopic"');
  if (!TYPES.includes(raw.type)) err(`"type" must be one of ${TYPES.join(', ')}`);
  if (typeof raw.question !== 'string' || !raw.question.trim()) err('missing "question"');
  if (typeof raw.explanation !== 'string') err('missing "explanation"');
  if (raw.exhibit !== undefined && typeof raw.exhibit !== 'string') err('"exhibit" must be text');
  if (![1, 2, 3].includes(raw.difficulty)) err('"difficulty" must be 1, 2 or 3');
  if (!Array.isArray(raw.options) || raw.options.some((o: unknown) => typeof o !== 'string')) {
    err('"options" must be a list of strings ([] for fill-in)');
    return errs;
  }
  const n = raw.options.length;
  switch (raw.type) {
    case 'single':
      if (n < 2) err('single needs at least 2 options');
      if (!isIndex(raw.answer, n)) err('"answer" must be the index (0-based) of the right option');
      break;
    case 'multi':
      if (n < 3) err('multi needs at least 3 options');
      if (!Array.isArray(raw.answer) || raw.answer.length < 2 || !raw.answer.every((a: unknown) => isIndex(a, n)))
        err('"answer" must be a list of 2+ option indexes');
      break;
    case 'order':
      if (n < 2) err('order needs at least 2 options');
      if (
        !Array.isArray(raw.answer) ||
        raw.answer.length !== n ||
        new Set(raw.answer).size !== n ||
        !raw.answer.every((a: unknown) => isIndex(a, n))
      )
        err('"answer" must list every option index exactly once, in the correct order');
      break;
    case 'match': {
      const t = raw.matchTargets;
      // Targets may be reused (e.g. several protocols → "TCP"), so only require 2+ choices.
      if (!Array.isArray(t) || t.length < 2) err('"matchTargets" must have at least 2 items');
      else if (!Array.isArray(raw.answer) || raw.answer.length !== n || !raw.answer.every((a: unknown) => isIndex(a, t.length)))
        err('"answer" must have one matchTargets index per option');
      break;
    }
    case 'fill':
      if (!Array.isArray(raw.answer) || raw.answer.length === 0 || raw.answer.some((a: unknown) => typeof a !== 'string'))
        err('"answer" must be a list of accepted text answers');
      break;
  }
  return errs;
}

export interface ImportResult {
  questions: Question[];
  errors: string[];
}

/** Parses a JSON string containing an array of questions (or { "questions": [...] }). */
export function parseQuestionFile(text: string): ImportResult {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { questions: [], errors: [`Not valid JSON: ${(e as Error).message}`] };
  }
  const list = Array.isArray(data) ? data : data?.questions;
  if (!Array.isArray(list)) return { questions: [], errors: ['Expected a list of questions'] };
  const errors: string[] = [];
  const questions: Question[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    const e = validateQuestion(raw);
    if (!e.length && seen.has(raw.id)) e.push(`${raw.id}: duplicate id`);
    if (e.length) errors.push(...e);
    else {
      seen.add(raw.id);
      questions.push({ ...raw, source: raw.source === 'ai' ? 'ai' : 'original' });
    }
  }
  return { questions, errors };
}
