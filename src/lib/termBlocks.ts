// Groups terminal lines so wide tables can scroll sideways instead of wrapping.

export interface TermLine {
  text: string;
  kind: 'input' | 'output';
}

export interface TermBlock {
  lines: TermLine[];
  /** A table too wide for a phone. Its columns only make sense unwrapped. */
  wide: boolean;
}

/** About how many characters fit across the terminal on a small iPhone. */
const FITS = 34;
// Two spaces after a full stop is just how IOS writes sentences.
const isTableRow = (t: string) => t.length > FITS && /[^\s.] {2,}\S/.test(t);

export function termBlocks(lines: TermLine[]): TermBlock[] {
  const out: TermBlock[] = [];
  for (const l of lines) {
    const last = out.at(-1);
    if (last && last.lines[0].kind === l.kind) last.lines.push(l);
    else out.push({ lines: [l], wide: false });
  }
  for (const b of out) b.wide = b.lines[0].kind === 'output' && b.lines.some((l) => isTableRow(l.text));
  return out;
}
