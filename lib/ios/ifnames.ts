// Interface name handling: "g0/1", "gi 0/1", "fa0/24", "lo0", "vlan 10" → canonical names.

const TYPES: { full: string; short: string; min: string }[] = [
  { full: 'GigabitEthernet', short: 'Gi', min: 'g' },
  { full: 'FastEthernet', short: 'Fa', min: 'f' },
  { full: 'Loopback', short: 'Lo', min: 'l' },
  { full: 'Vlan', short: 'Vl', min: 'v' },
  { full: 'Port-channel', short: 'Po', min: 'po' },
  { full: 'Serial', short: 'Se', min: 's' },
];

/** Returns the canonical name, or null if this doesn't look like an interface. */
export function normalizeIfName(raw: string): string | null {
  const m = raw.trim().replace(/\s+/g, '').match(/^([a-zA-Z-]+)(\d+(?:\/\d+)*(?:\.\d+)?)$/);
  if (!m) return null;
  const word = m[1].toLowerCase();
  const num = m[2];
  // Order matters: "po" must be checked before "p..."; prefixes must be at least the type's minimum.
  for (const t of TYPES) {
    if (t.full.toLowerCase().startsWith(word) && word.startsWith(t.min)) {
      return `${t.full}${num}`;
    }
  }
  return null;
}

export function shortIfName(full: string): string {
  for (const t of TYPES) if (full.startsWith(t.full)) return t.short + full.slice(t.full.length);
  return full;
}

/** True when the token is only an interface type with no number ("gig", "fa"). */
export function isBareIfType(tok: string): boolean {
  const w = tok.toLowerCase();
  return /^[a-z-]+$/.test(w) && TYPES.some((t) => t.full.toLowerCase().startsWith(w) && w.startsWith(t.min));
}

/**
 * Expands "f0/1 - 5, f0/7" or "g0/1-2" into canonical names.
 * Returns null if any part is invalid.
 */
export function expandRange(spec: string): string[] | null {
  const out: string[] = [];
  for (const part of spec.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = part.replace(/\s+/g, '').match(/^([a-zA-Z-]+)(\d+(?:\/\d+)*\/)(\d+)(?:-(\d+))?$/);
    if (!m) {
      const single = normalizeIfName(part);
      if (!single) return null;
      out.push(single);
      continue;
    }
    const base = normalizeIfName(`${m[1]}${m[2]}${m[3]}`);
    if (!base) return null;
    const prefix = base.slice(0, base.length - m[3].length);
    const from = Number(m[3]);
    const to = m[4] ? Number(m[4]) : from;
    if (to < from) return null;
    for (let i = from; i <= to; i++) out.push(`${prefix}${i}`);
  }
  return out.length ? out : null;
}

/** Natural sort so Fa0/2 comes before Fa0/10. */
export function compareIfNames(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}
