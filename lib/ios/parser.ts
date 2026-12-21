// A small command-tree engine that behaves like the IOS CLI:
// - any unique prefix of a keyword works ("sh ip int br")
// - "?" lists what can come next, "sh?" lists keywords starting with "sh"
// - tab completes a unique prefix

import { isValidIPv4, maskToPrefix } from '../subnet';
import { isBareIfType, normalizeIfName } from './ifnames';

export type ArgType = 'word' | 'num' | 'ip' | 'mask' | 'iface' | 'line';

export interface RunCtx {
  args: string[];
  negate: boolean;
}

export interface CmdNode {
  kw?: string;
  arg?: ArgType;
  /** Placeholder shown in "?" help for args, e.g. "A.B.C.D" or "<1-4094>". */
  label?: string;
  help: string;
  min?: number;
  max?: number;
  children?: CmdNode[];
  /** Present on nodes where the command may end. Returns output lines. */
  run?: (ctx: RunCtx) => string[] | void;
  /** Hide from "?" (e.g. aliases). */
  hidden?: boolean;
}

export const kw = (word: string, help: string, rest: Partial<CmdNode> = {}): CmdNode => ({ kw: word, help, ...rest });
export const arg = (type: ArgType, label: string, help: string, rest: Partial<CmdNode> = {}): CmdNode => ({
  arg: type,
  label,
  help,
  ...rest,
});

export function tokenize(line: string): string[] {
  return line.trim().split(/\s+/).filter(Boolean);
}

function argMatches(node: CmdNode, tok: string): boolean {
  switch (node.arg) {
    case 'num': {
      if (!/^\d+$/.test(tok)) return false;
      const n = Number(tok);
      return (node.min === undefined || n >= node.min) && (node.max === undefined || n <= node.max);
    }
    case 'ip':
      return isValidIPv4(tok);
    case 'mask':
      try {
        maskToPrefix(tok);
        return true;
      } catch {
        return false;
      }
    case 'iface':
      return normalizeIfName(tok) !== null;
    case 'word':
    case 'line':
      return true;
    default:
      return false;
  }
}

export type ParseResult =
  | { ok: true; node: CmdNode; args: string[] }
  | { ok: false; kind: 'invalid' | 'ambiguous' | 'incomplete'; tokenIndex: number; matches?: string[] };

/** Keyword siblings whose word starts with `tok` (exact match wins). */
function keywordMatches(level: CmdNode[], tok: string): CmdNode[] {
  const t = tok.toLowerCase();
  const exact = level.filter((n) => n.kw && n.kw.toLowerCase() === t);
  if (exact.length) return exact;
  return level.filter((n) => n.kw && n.kw.toLowerCase().startsWith(t));
}

interface WalkResult {
  node?: CmdNode;
  args: string[];
  /** Options for the next token. */
  level: CmdNode[];
  /** A free-text arg swallowed the rest of the line. */
  consumedRest: boolean;
  error?: { kind: 'invalid' | 'ambiguous'; tokenIndex: number; matches?: string[] };
}

/** Walks the tree as far as the tokens go. `tokens` must not contain "?". */
function walk(root: CmdNode[], tokens: string[]): WalkResult {
  let level = root;
  let node: CmdNode | undefined;
  const args: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const kws = keywordMatches(level, tok);
    if (kws.length > 1) {
      return { node, args, level, consumedRest: false, error: { kind: 'ambiguous', tokenIndex: i, matches: kws.map((k) => k.kw!) } };
    }
    if (kws.length === 1) {
      node = kws[0];
      level = node.children ?? [];
      continue;
    }
    // "gig 0/1" arrives as two tokens; glue them when an interface is expected.
    if (level.some((n) => n.arg === 'iface') && isBareIfType(tok) && i + 1 < tokens.length && normalizeIfName(tok + tokens[i + 1])) {
      tok = tok + tokens[++i];
    }
    const argNode = level.find((n) => n.arg && n.arg !== 'line' && argMatches(n, tok)) ?? level.find((n) => n.arg === 'line');
    if (!argNode) return { node, args, level, consumedRest: false, error: { kind: 'invalid', tokenIndex: i } };
    node = argNode;
    if (argNode.arg === 'line') {
      args.push(tokens.slice(i).join(' '));
      return { node, args, level: [], consumedRest: true };
    }
    args.push(argNode.arg === 'iface' ? normalizeIfName(tok)! : tok);
    level = argNode.children ?? [];
  }
  return { node, args, level, consumedRest: false };
}

export function parse(root: CmdNode[], tokens: string[]): ParseResult {
  const w = walk(root, tokens);
  if (w.error) return { ok: false, ...w.error };
  if (!w.node || !w.node.run) return { ok: false, kind: 'incomplete', tokenIndex: tokens.length };
  return { ok: true, node: w.node, args: w.args };
}

export interface HelpItem {
  word: string;
  help: string;
}

/**
 * What may come next. `partial` is the word being typed (may be "").
 * Returns help items plus whether the line could be submitted as-is (<cr>).
 */
export function helpFor(root: CmdNode[], done: string[], partial: string): { items: HelpItem[]; canEnd: boolean } {
  const w = walk(root, done);
  if (w.error) return { items: [], canEnd: false };
  const level = w.level;
  const canEnd = done.length > 0 && (w.consumedRest || !!w.node?.run);
  const p = partial.toLowerCase();
  const items: HelpItem[] = level
    .filter((n) => !n.hidden)
    .filter((n) => (n.kw ? n.kw.toLowerCase().startsWith(p) : p === ''))
    .map((n) => ({ word: n.kw ?? n.label ?? `<${n.arg}>`, help: n.help }));
  return { items, canEnd: canEnd && p === '' };
}

/** Tab completion: completes the last word if exactly one keyword fits. */
export function complete(root: CmdNode[], line: string): string {
  if (/\s$/.test(line) || !line.trim()) return line;
  const tokens = tokenize(line);
  const partial = tokens.pop()!;
  // With a non-empty partial word, helpFor only returns matching keywords.
  const { items } = helpFor(root, tokens, partial);
  if (items.length !== 1) return line;
  return line.slice(0, line.length - partial.length) + items[0].word + ' ';
}
