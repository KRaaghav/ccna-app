import type { Lab } from '../data/labs';

/** The diagram node a lab device is drawn as. */
export const nodeFor = (topology: Lab['topology'], device: string) => topology.nodes.find((n) => n.id === device) ?? topology.nodes.find((n) => n.label === device);

/** "SW1 is online", "R1 and R2 are online". */
export function onlineLine(names: string[]): string {
  if (names.length === 1) return `${names[0]} is online`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} are online`;
}
