// The simulated IOS command line: modes, prompts and every supported command.

import { intToIp, ipToInt, isValidIPv4, maskToPrefix, subnetInfo } from '../subnet';
import { isExtendedNumber, isStandardNumber, parseAclEntry } from './acl';
import { createDevice, DeviceOptions, ensureIface, isPhysical, reachesV6, routeLookup } from './device';
import { parseV6, parseV6Prefix, v6Net } from './ipv6';
import { expandRange, shortIfName } from './ifnames';
import { arg, CmdNode, complete, helpFor, kw, parse, RunCtx, tokenize } from './parser';
import * as show from './show';
import { ChannelMode, DeviceState, IfaceState, SwitchportMode, Violation } from './types';

export type Mode = 'user' | 'priv' | 'config' | 'if' | 'vlan' | 'router' | 'line' | 'dhcp' | 'nacl';

const INVALID = "% Invalid input detected at '^' marker.";

/** Parses "10,20,30-32" into VLAN ids (1-4094), or null if invalid. */
export function parseVlanList(spec: string): number[] | null {
  const out: number[] = [];
  for (const part of spec.split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b > 4094 || b < a) return null;
    for (let v = a; v <= b; v++) out.push(v);
  }
  return out;
}

export class IosSession {
  d: DeviceState;
  mode: Mode = 'user';
  history: string[] = [];
  /** Commands the device accepted, in lower case. */
  accepted: string[] = [];
  // What the current sub-mode is editing:
  private ifaces: string[] = [];
  private vlanIds: number[] = [];
  private ospfPid = 0;
  private lineKey: 'con' | 'vty' = 'con';
  private poolName = '';
  private aclName = '';
  private trees: Record<Mode, CmdNode[]>;

  constructor(device: DeviceState | DeviceOptions) {
    this.d = 'interfaces' in device ? device : createDevice(device);
    this.trees = this.buildTrees();
  }

  prompt(): string {
    const h = this.d.hostname;
    switch (this.mode) {
      case 'user':
        return `${h}>`;
      case 'priv':
        return `${h}#`;
      case 'config':
        return `${h}(config)#`;
      case 'if':
        if (this.ifaces.length > 1) return `${h}(config-if-range)#`;
        return this.ifaces[0]?.includes('.') ? `${h}(config-subif)#` : `${h}(config-if)#`;
      case 'vlan':
        return `${h}(config-vlan)#`;
      case 'router':
        return `${h}(config-router)#`;
      case 'line':
        return `${h}(config-line)#`;
      case 'dhcp':
        return `${h}(dhcp-config)#`;
      case 'nacl':
        return `${h}(config-${this.d.acls[this.aclName]?.type === 'extended' ? 'ext' : 'std'}-nacl)#`;
    }
  }

  /** Runs one line and returns the output lines. */
  execute(rawLine: string): string[] {
    const line = rawLine.replace(/\t/g, ' ');
    if (!line.trim()) return [];
    if (line.trim().endsWith('?')) return this.help(line);
    this.history.push(line.trim());
    let tokens = tokenize(line);
    let tree = this.trees[this.mode];
    let negate = false;
    const configMode = this.mode !== 'user' && this.mode !== 'priv';
    let offset = 0; // tokens skipped (for the ^ marker)

    if (configMode && tokens[0].toLowerCase() === 'do') {
      tree = this.trees.priv;
      tokens = tokens.slice(1);
      offset = 1;
    } else if (configMode && tokens[0].toLowerCase() === 'no') {
      negate = true;
      tokens = tokens.slice(1);
      offset = 1;
    }
    if (!tokens.length) return ['% Incomplete command.'];

    let r = parse(tree, tokens);
    // Like real IOS, global commands also work from inside sub-modes.
    // ("ip route" inside interface mode fails on "route", not "ip", so try on any failure.)
    if (!r.ok && configMode && tree !== this.trees.config && tree !== this.trees.priv) {
      const g = parse(this.trees.config, tokens);
      if (g.ok) {
        this.mode = 'config';
        r = g;
      }
    }
    if (!r.ok) {
      if (r.kind === 'incomplete') return ['% Incomplete command.'];
      if (r.kind === 'ambiguous') return [`% Ambiguous command:  "${line.trim()}"`];
      return [this.caret(line, r.tokenIndex + offset), INVALID];
    }
    this.accepted.push(this.expand(this.mode, line).toLowerCase());
    return r.node.run!({ args: r.args, negate }) ?? [];
  }

  /** Spells out short forms: "sh ip int br" becomes "show ip interface brief". */
  private expand(mode: Mode, line: string): string {
    const lead = /^\s*(do|no)\s+/i.exec(line)?.[0] ?? '';
    const tree = this.trees[lead.trim().toLowerCase() === 'do' ? 'priv' : mode];
    let out = '';
    for (const word of tokenize(line.slice(lead.length))) out = `${complete(tree, out + word).trimEnd()} `;
    return `${lead.trim() ? `${lead.trim()} ` : ''}${out}`.trim();
  }

  /** Every mode where this line would be a complete, valid command. */
  worksIn(line: string): Mode[] {
    const tokens = tokenize(line);
    if (tokens[0]?.toLowerCase() === 'no') tokens.shift();
    if (!tokens.length) return [];
    return (Object.keys(this.trees) as Mode[]).filter((m) => parse(this.trees[m], tokens).ok);
  }

  /** Tab completion for the current mode. */
  complete(line: string): string {
    const t = tokenize(line);
    if (t[0] && ['do', 'no'].includes(t[0].toLowerCase()) && t.length > 1) {
      const rest = line.replace(/^\s*\S+\s+/, '');
      const prefix = line.slice(0, line.length - rest.length);
      const tree = t[0].toLowerCase() === 'do' ? this.trees.priv : this.trees[this.mode];
      return prefix + complete(tree, rest);
    }
    return complete(this.trees[this.mode], line);
  }

  /** Words that could come next — used for the hint chips above the keyboard. */
  suggestions(line: string): string[] {
    const endsWithSpace = /\s$/.test(line) || line === '';
    const tokens = tokenize(line);
    const partial = endsWithSpace ? '' : tokens.pop() ?? '';
    let tree = this.trees[this.mode];
    if (tokens[0] && ['do', 'no'].includes(tokens[0].toLowerCase())) {
      if (tokens[0].toLowerCase() === 'do') tree = this.trees.priv;
      tokens.shift();
    }
    return helpFor(tree, tokens, partial)
      .items.map((i) => i.word);
  }

  private caret(line: string, tokenIndex: number): string {
    // Find where token N starts in the original line.
    let pos = 0;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    let n = 0;
    while ((m = re.exec(line))) {
      if (n === tokenIndex) {
        pos = m.index;
        break;
      }
      n++;
      pos = line.length;
    }
    return ' '.repeat(this.prompt().length + pos) + '^';
  }

  private help(line: string): string[] {
    const body = line.replace(/\?\s*$/, '');
    const endsWithSpace = body === '' || /\s$/.test(body);
    const tokens = tokenize(body);
    const partial = endsWithSpace ? '' : tokens.pop() ?? '';
    let tree = this.trees[this.mode];
    if (tokens[0] && ['do', 'no'].includes(tokens[0].toLowerCase()) && this.mode !== 'user' && this.mode !== 'priv') {
      if (tokens[0].toLowerCase() === 'do') tree = this.trees.priv;
      tokens.shift();
    }
    const { items, canEnd } = helpFor(tree, tokens, partial);
    if (!items.length && !canEnd) return ['% Unrecognized command'];
    if (partial) return [items.map((i) => i.word).join('  ')];
    const width = Math.max(...items.map((i) => i.word.length), 4) + 2;
    const out = items.map((i) => `  ${i.word.padEnd(width)}${i.help}`);
    if (canEnd) out.push('  <cr>');
    return out;
  }

  // ---------- helpers used by commands ----------

  private forIfaces(fn: (i: IfaceState) => string[] | void): string[] {
    const out: string[] = [];
    for (const name of this.ifaces) {
      const i = this.d.interfaces[name];
      if (i) out.push(...(fn(i) ?? []));
    }
    return out;
  }

  private ifaceRef(name: string): IfaceState | null {
    return ensureIface(this.d, name);
  }

  private setIp(i: IfaceState, addr: string, mask: string): string[] {
    const prefix = maskToPrefix(mask);
    const info = subnetInfo(addr, prefix);
    if (prefix < 31 && (addr === info.network || addr === info.broadcast)) return [`Bad mask /${prefix} for address ${addr}`];
    for (const other of Object.values(this.d.interfaces)) {
      if (other === i || !other.ip || other.ip === 'dhcp') continue;
      const op = maskToPrefix(other.ip.mask);
      const shorter = Math.min(op, prefix);
      if (subnetInfo(other.ip.addr, shorter).network === subnetInfo(addr, shorter).network) {
        return [`% ${info.network} overlaps with ${other.name}`];
      }
    }
    i.ip = { addr, mask };
    return [];
  }

  private requireAccess(i: IfaceState): string[] | null {
    if (i.mode !== 'access') return [`Command rejected: ${i.name} is a dynamic port.`];
    return null;
  }

  // ---------- command trees ----------

  private buildTrees(): Record<Mode, CmdNode[]> {
    const d = this.d;
    const isSwitch = d.kind === 'switch';
    const end = kw('end', 'Exit to privileged EXEC mode', { run: () => void (this.mode = 'priv') });
    const exitSub = kw('exit', 'Exit from this mode', { run: () => void (this.mode = 'config') });

    // ----- show -----
    const showTree = kw('show', 'Show running system information', {
      children: [
        kw('running-config', 'Current operating configuration', { run: () => show.runningConfig(d) }),
        kw('startup-config', 'Contents of startup configuration', {
          run: () => (d.saved ? d.saved.split('\n') : ['startup-config is not present']),
        }),
        kw('ip', 'IP information', {
          children: [
            kw('interface', 'IP interface status and configuration', {
              children: [kw('brief', 'Brief summary of IP status and configuration', { run: () => show.showIpIntBrief(d) })],
            }),
            kw('route', 'IP routing table', { run: () => show.showIpRoute(d) }),
            kw('ospf', 'OSPF information', { run: () => show.showIpOspf(d) }),
            kw('protocols', 'IP routing protocol process parameters', { run: () => show.showIpProtocols(d) }),
            kw('nat', 'IP NAT information', {
              children: [kw('translations', 'Translation entries', { run: () => show.showIpNatTranslations(d) })],
            }),
            kw('dhcp', 'DHCP information', {
              children: [kw('pool', 'DHCP pools information', { run: () => show.showIpDhcpPool(d) })],
            }),
            kw('ssh', 'Information on SSH', { run: () => show.showIpSsh(d) }),
          ],
        }),
        kw('ipv6', 'IPv6 information', {
          children: [
            kw('interface', 'IPv6 interface status and configuration', {
              children: [kw('brief', 'Brief summary of IPv6 status and configuration', { run: () => show.showIpv6IntBrief(d) })],
            }),
            kw('route', 'IPv6 routing table', { run: () => show.showIpv6Route(d) }),
          ],
        }),
        kw('ntp', 'Network time protocol', { children: [kw('associations', 'NTP associations', { run: () => show.showNtp(d) })] }),
        kw('logging', 'Show the contents of logging buffers', { run: () => show.showLogging(d) }),
        ...(isSwitch
          ? [
              kw('spanning-tree', 'Spanning tree topology', { run: () => show.showSpanningTree(d) }),
              kw('vlan', 'VTP VLAN status', {
                run: () => show.showVlanBrief(d),
                children: [kw('brief', 'VTP all VLAN status in brief', { run: () => show.showVlanBrief(d) })],
              }),
              kw('etherchannel', 'EtherChannel information', {
                children: [kw('summary', 'One-line summary per channel-group', { run: () => show.showEtherchannelSummary(d) })],
              }),
              kw('port-security', 'Show secure port information', {
                run: () => show.showPortSecurity(d),
                children: [
                  kw('interface', 'Show secure interface', {
                    children: [arg('iface', 'WORD', 'Interface name', { run: ({ args }) => show.showPortSecurity(d, args[0]) })],
                  }),
                ],
              }),
            ]
          : []),
        kw('interfaces', 'Interface status and configuration', {
          children: [
            kw('trunk', 'Show interface trunk information', { run: () => show.showInterfacesTrunk(d) }),
            kw('status', 'Show interface line status', { run: () => show.showInterfacesStatus(d) }),
          ],
        }),
        kw('access-lists', 'List access lists', { run: () => show.showAccessLists(d) }),
        kw('version', 'System hardware and software status', { run: () => show.showVersion(d) }),
        kw('history', 'Display the session command history', { run: () => this.history.slice(-20).map((h) => `  ${h}`) }),
      ],
    });

    const ping = kw('ping', 'Send echo messages', {
      children: [
        arg('word', 'WORD', 'Ping destination address', {
          run: ({ args }) => {
            const v6 = args[0].includes(':');
            if (v6 ? !parseV6(args[0]) : !isValidIPv4(args[0])) return ['% Unrecognized host or address, or protocol not running.'];
            const own = Object.values(d.interfaces).some((i) => i.ip && i.ip !== 'dhcp' && i.ip.addr === args[0]);
            const ok = v6 ? reachesV6(d, args[0]) : own || routeLookup(d, args[0]) !== null;
            return [
              'Type escape sequence to abort.',
              `Sending 5, 100-byte ICMP Echos to ${args[0]}, timeout is 2 seconds:`,
              ok ? '!!!!!' : '.....',
              `Success rate is ${ok ? '100 percent (5/5)' : '0 percent (0/5)'}`,
              ...(ok ? [] : ['(Simulator: no route to that address — check IPs, no shutdown and routes.)']),
            ];
          },
        }),
      ],
    });

    const user: CmdNode[] = [
      kw('enable', 'Turn on privileged commands', { run: () => void (this.mode = 'priv') }),
      kw('exit', 'Exit from the EXEC', { run: () => ['(Session restarted)'] }),
      showTree,
      ping,
    ];

    const save = () => {
      d.saved = show.runningConfig(d).slice(2).join('\n');
      return ['Building configuration...', '[OK]'];
    };
    const priv: CmdNode[] = [
      kw('enable', 'Turn on privileged commands', { hidden: true, run: () => [] }),
      kw('configure', 'Enter configuration mode', {
        children: [
          kw('terminal', 'Configure from the terminal', {
            run: () => {
              this.mode = 'config';
              return ['Enter configuration commands, one per line.  End with CNTL/Z.'];
            },
          }),
        ],
      }),
      kw('disable', 'Turn off privileged commands', { run: () => void (this.mode = 'user') }),
      kw('exit', 'Exit from the EXEC', { run: () => void (this.mode = 'user') }),
      kw('copy', 'Copy from one file to another', {
        children: [
          kw('running-config', 'Copy from current system configuration', {
            children: [kw('startup-config', 'Copy to startup configuration', { run: () => ['Destination filename [startup-config]?', ...save()] })],
          }),
        ],
      }),
      kw('write', 'Write running configuration to memory', { run: save, children: [kw('memory', 'Write to NV memory', { run: save })] }),
      kw('reload', 'Halt and perform a cold restart', { run: () => ['(The simulator does not reload. Your config stays as is.)'] }),
      kw('clear', 'Reset functions', {
        children: [kw('ip', 'IP', { children: [kw('nat', 'Clear NAT', { children: [kw('translation', 'Clear dynamic translations', { children: [kw('*', 'Delete all dynamic translations', { run: () => [] })] })] })] })],
      }),
      showTree,
      ping,
    ];

    // ----- global config -----
    const ifaceEnter = arg('iface', 'WORD', 'Interface name, e.g. g0/0 or fa0/1', {
      run: ({ args, negate }) => {
        const name = args[0];
        if (negate) {
          if (/^(Loopback|Vlan|Port-channel)|\./.test(name) && d.interfaces[name]) delete d.interfaces[name];
          return [];
        }
        if (!this.ifaceRef(name)) return [INVALID];
        this.ifaces = [name];
        this.mode = 'if';
      },
    });

    const config: CmdNode[] = [
      kw('hostname', 'Set system\'s network name', {
        children: [arg('word', 'WORD', "This system's network name", { run: ({ args }) => void (d.hostname = args[0].slice(0, 63)) })],
      }),
      kw('enable', 'Modify enable password parameters', {
        children: [
          kw('secret', 'Assign the privileged level secret', {
            run: ({ negate }) => void (negate && (d.enableSecret = undefined)),
            children: [arg('line', 'LINE', 'The UNENCRYPTED (cleartext) secret', { run: ({ args, negate }) => void (d.enableSecret = negate ? undefined : args[0]) })],
          }),
          kw('password', 'Assign the privileged level password', {
            run: ({ negate }) => void (negate && (d.enablePassword = undefined)),
            children: [arg('line', 'LINE', 'The UNENCRYPTED (cleartext) password', { run: ({ args, negate }) => void (d.enablePassword = negate ? undefined : args[0]) })],
          }),
        ],
      }),
      kw('interface', 'Select an interface to configure', {
        children: [
          kw('range', 'interface range command', {
            children: [
              arg('line', 'WORD', 'e.g. f0/1 - 4, f0/7', {
                run: ({ args }) => {
                  const list = expandRange(args[0]);
                  if (!list || list.some((n) => !this.ifaceRef(n))) return ['% Command rejected: invalid range'];
                  this.ifaces = list;
                  this.mode = 'if';
                },
              }),
            ],
          }),
          ifaceEnter,
        ],
      }),
      ...(isSwitch
        ? [
            kw('vlan', 'VLAN commands', {
              children: [
                arg('word', '<1-4094>', 'VLAN ID(s), e.g. 10 or 10,20', {
                  run: ({ args, negate }) => {
                    const ids = parseVlanList(args[0]);
                    if (!ids) return ['% Bad VLAN list'];
                    if (negate) {
                      for (const v of ids) if (v !== 1) delete d.vlans[v];
                      return ids.includes(1) ? ['%Default VLAN 1 may not be deleted.'] : [];
                    }
                    for (const v of ids) d.vlans[v] ??= { name: `VLAN${String(v).padStart(4, '0')}` };
                    this.vlanIds = ids;
                    this.mode = 'vlan';
                  },
                }),
              ],
            }),
            kw('spanning-tree', 'Spanning Tree Subsystem', {
              children: [
                kw('mode', 'Spanning tree operating mode', {
                  children: [
                    kw('pvst', 'Per-Vlan spanning tree mode', { run: () => void (d.stpMode = 'pvst') }),
                    kw('rapid-pvst', 'Per-Vlan rapid spanning tree mode', { run: ({ negate }) => void (d.stpMode = negate ? 'pvst' : 'rapid-pvst') }),
                  ],
                }),
                kw('vlan', 'VLAN Switch Spanning Tree', {
                  children: [
                    arg('word', 'WORD', 'vlan range', {
                      children: [
                        kw('root', 'Configure switch as root', {
                          children: [
                            kw('primary', 'Configure this switch as primary root for this spanning tree', {
                              run: ({ args, negate }) => {
                                const ids = parseVlanList(args[0]);
                                if (!ids) return ['% Bad VLAN list'];
                                for (const v of ids) delete d.stpPriority[v];
                                d.stpRootPrimary = negate ? d.stpRootPrimary.filter((v) => !ids.includes(v)) : [...new Set([...d.stpRootPrimary, ...ids])];
                              },
                            }),
                            kw('secondary', 'Configure switch as secondary root', { run: ({ args, negate }) => this.stpPriority(args[0], negate ? null : 28672) }),
                          ],
                        }),
                        kw('priority', 'Set the bridge priority for the spanning tree', {
                          children: [arg('num', '<0-61440>', 'bridge priority in increments of 4096', { min: 0, max: 61440, run: ({ args, negate }) => this.stpPriority(args[0], negate ? null : Number(args[1])) })],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ]
        : []),
      kw('ip', 'Global IP configuration subcommands', {
        children: [
          kw('route', 'Establish static routes', {
            children: [
              arg('ip', 'A.B.C.D', 'Destination prefix', {
                children: [
                  arg('mask', 'A.B.C.D', 'Destination prefix mask', {
                    children: [
                      ...(['ip', 'iface'] as const).map((t) =>
                        arg(t, t === 'ip' ? 'A.B.C.D' : 'WORD', t === 'ip' ? 'Forwarding router\'s address' : 'Exit interface', {
                          run: (c: RunCtx) => this.ipRoute(c),
                          children: [arg('num', '<1-255>', 'Distance metric for this route', { min: 1, max: 255, run: (c: RunCtx) => this.ipRoute(c) })],
                        }),
                      ),
                    ],
                  }),
                ],
              }),
            ],
          }),
          kw('domain-name', 'Define the default domain name', {
            children: [arg('word', 'WORD', 'Default domain name', { run: ({ args, negate }) => void (d.domainName = negate ? undefined : args[0]) })],
          }),
          kw('domain', 'IP DNS Resolver', {
            children: [kw('name', 'Define the default domain name', { children: [arg('word', 'WORD', 'Default domain name', { run: ({ args, negate }) => void (d.domainName = negate ? undefined : args[0]) })] })],
          }),
          kw('ssh', 'Configure ssh options', {
            children: [
              kw('version', 'Specify protocol version to be supported', {
                children: [arg('num', '<1-2>', 'Protocol version', { min: 1, max: 2, run: ({ args, negate }) => void (d.sshVersion = negate ? undefined : (Number(args[0]) as 1 | 2)) })],
              }),
            ],
          }),
          ...(isSwitch
            ? [
                kw('default-gateway', 'Specify default gateway (if not routing IP)', {
                  children: [arg('ip', 'A.B.C.D', 'IP address of default gateway', { run: ({ args, negate }) => void (d.defaultGateway = negate ? undefined : args[0]) })],
                }),
              ]
            : []),
          kw('access-list', 'Named access-list', {
            children: (['standard', 'extended'] as const).map((type) =>
              kw(type, `${type === 'standard' ? 'Standard' : 'Extended'} Access List`, {
                children: [
                  arg('word', 'WORD', 'Access-list name', {
                    run: ({ args, negate }) => {
                      if (negate) {
                        delete d.acls[args[0]];
                        return;
                      }
                      const existing = d.acls[args[0]];
                      if (existing && existing.type !== type) return [`% ${args[0]} is already a ${existing.type} access list`];
                      d.acls[args[0]] ??= { name: args[0], type, entries: [] };
                      this.aclName = args[0];
                      this.mode = 'nacl';
                    },
                  }),
                ],
              }),
            ),
          }),
          kw('nat', 'NAT configuration commands', {
            children: [
              kw('inside', 'Inside address translation', {
                children: [
                  kw('source', 'Source address translation', {
                    children: [
                      kw('list', 'Specify access list describing local addresses', {
                        children: [
                          arg('word', 'WORD', 'Access list number or name', {
                            children: [
                              kw('interface', 'Specify interface for global address', {
                                children: [
                                  arg('iface', 'WORD', 'Interface', {
                                    run: (c: RunCtx) => this.natDynamic(c.args[0], { iface: c.args[1] }, false, c.negate),
                                    children: [kw('overload', 'Overload an address translation', { run: (c: RunCtx) => this.natDynamic(c.args[0], { iface: c.args[1] }, true, c.negate) })],
                                  }),
                                ],
                              }),
                              kw('pool', 'Name pool of global addresses', {
                                children: [
                                  arg('word', 'WORD', 'Pool name', {
                                    run: (c: RunCtx) => this.natDynamic(c.args[0], { pool: c.args[1] }, false, c.negate),
                                    children: [kw('overload', 'Overload an address translation', { run: (c: RunCtx) => this.natDynamic(c.args[0], { pool: c.args[1] }, true, c.negate) })],
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                      kw('static', 'Specify static local->global mapping', {
                        children: [
                          arg('ip', 'A.B.C.D', 'Inside local IP address', {
                            children: [
                              arg('ip', 'A.B.C.D', 'Inside global IP address', {
                                run: ({ args, negate }) => {
                                  d.nat.rules = d.nat.rules.filter((r) => !(r.kind === 'static' && r.local === args[0]));
                                  if (!negate) d.nat.rules.push({ kind: 'static', local: args[0], global: args[1] });
                                },
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              kw('pool', 'Define pool of addresses', {
                children: [
                  arg('word', 'WORD', 'Pool name', {
                    children: [
                      arg('ip', 'A.B.C.D', 'Start IP address', {
                        children: [
                          arg('ip', 'A.B.C.D', 'End IP address', {
                            children: [
                              kw('netmask', 'Specify the network mask', {
                                children: [
                                  arg('mask', 'A.B.C.D', 'Network mask', {
                                    run: ({ args, negate }) => {
                                      if (negate) delete d.nat.pools[args[0]];
                                      else d.nat.pools[args[0]] = { start: args[1], end: args[2], mask: args[3] };
                                    },
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          kw('dhcp', 'Configure DHCP server and relay parameters', {
            children: [
              kw('excluded-address', 'Prevent DHCP from assigning certain addresses', {
                children: [
                  arg('ip', 'A.B.C.D', 'Low IP address', {
                    run: ({ args, negate }) => this.dhcpExclude(args[0], args[0], negate),
                    children: [arg('ip', 'A.B.C.D', 'High IP address', { run: ({ args, negate }) => this.dhcpExclude(args[0], args[1], negate) })],
                  }),
                ],
              }),
              kw('pool', 'Configure DHCP address pools', {
                children: [
                  arg('word', 'WORD', 'Pool name', {
                    run: ({ args, negate }) => {
                      if (negate) {
                        delete d.dhcp.pools[args[0]];
                        return;
                      }
                      d.dhcp.pools[args[0]] ??= { name: args[0] };
                      this.poolName = args[0];
                      this.mode = 'dhcp';
                    },
                  }),
                ],
              }),
              ...(isSwitch
                ? [
                    kw('snooping', 'DHCP Snooping', {
                      run: ({ negate }) => void (d.dhcpSnooping.enabled = !negate),
                      children: [kw('vlan', 'DHCP Snooping vlan', { children: [arg('word', 'WORD', 'DHCP Snooping vlan range', { run: ({ args, negate }) => void (d.dhcpSnooping.vlans = negate ? '' : args[0]) })] })],
                    }),
                  ]
                : []),
            ],
          }),
        ],
      }),
      ...(isSwitch
        ? []
        : [
            kw('router', 'Enable a routing process', {
              children: [
                kw('ospf', 'Open Shortest Path First (OSPF)', {
                  children: [
                    arg('num', '<1-65535>', 'Process ID', {
                      min: 1,
                      max: 65535,
                      run: ({ args, negate }) => {
                        const pid = Number(args[0]);
                        if (negate) {
                          d.ospf = d.ospf.filter((p) => p.pid !== pid);
                          return;
                        }
                        if (!d.ospf.find((p) => p.pid === pid)) d.ospf.push({ pid, networks: [], passive: [], passiveDefault: false, defaultOriginate: false });
                        this.ospfPid = pid;
                        this.mode = 'router';
                      },
                    }),
                  ],
                }),
              ],
            }),
            kw('ipv6', 'Global IPv6 configuration commands', {
              children: [
                kw('unicast-routing', 'Enable unicast routing', { run: ({ negate }) => void (d.ipv6Routing = !negate) }),
                kw('route', 'Configure static routes', {
                  children: [
                    arg('word', 'X:X:X:X::X/<0-128>', 'IPv6 prefix', {
                      children: [
                        arg('word', 'X:X:X:X::X', 'IPv6 address of next hop', {
                          run: (c: RunCtx) => this.ipv6Route(c),
                          children: [arg('num', '<1-254>', 'Administrative distance', { min: 1, max: 254, run: (c: RunCtx) => this.ipv6Route(c) })],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ]),
      kw('access-list', 'Add an access list entry', {
        children: [
          arg('num', '<1-2699>', 'IP access list number (1-99 standard, 100-199 extended)', {
            min: 1,
            max: 2699,
            run: ({ args, negate }) => {
              if (negate) delete d.acls[args[0]];
            },
            children: [
              arg('line', 'LINE', 'permit | deny | remark ...', {
                run: ({ args, negate }) => {
                  if (negate) {
                    delete d.acls[args[0]];
                    return;
                  }
                  return this.addAclEntry(args[0], tokenize(args[1]));
                },
              }),
            ],
          }),
        ],
      }),
      kw('username', 'Establish User Name Authentication', {
        children: [
          arg('word', 'WORD', 'User name', {
            run: ({ args, negate }) => void (negate && delete d.users[args[0]]),
            children: [
              ...(['secret', 'password'] as const).map((k) =>
                kw(k, `Specify the ${k} for the user`, {
                  children: [arg('line', 'LINE', `The UNENCRYPTED (cleartext) user ${k}`, { run: ({ args }) => void (d.users[args[0]] = { secret: args[1], privilege: d.users[args[0]]?.privilege ?? 1 }) })],
                }),
              ),
              kw('privilege', 'Set user privilege level', {
                children: [
                  arg('num', '<0-15>', 'User privilege level', {
                    min: 0,
                    max: 15,
                    children: (['secret', 'password'] as const).map((k) =>
                      kw(k, `Specify the ${k} for the user`, {
                        children: [arg('line', 'LINE', 'The UNENCRYPTED (cleartext) secret', { run: ({ args }) => void (d.users[args[0]] = { secret: args[2], privilege: Number(args[1]) }) })],
                      }),
                    ),
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      kw('crypto', 'Encryption module', {
        children: [
          kw('key', 'Long term key operations', {
            children: [
              kw('generate', 'Generate new keys', {
                children: [
                  kw('rsa', 'Generate RSA keys', {
                    run: () => this.genRsa(1024, true),
                    children: [
                      kw('modulus', 'Provide number of modulus bits on the command line', {
                        children: [arg('num', '<360-4096>', 'size of the key modulus', { min: 360, max: 4096, run: ({ args }) => this.genRsa(Number(args[0]), false) })],
                      }),
                      kw('general-keys', 'Generate a general purpose RSA key pair', {
                        run: () => this.genRsa(1024, true),
                        children: [
                          kw('modulus', 'Provide number of modulus bits on the command line', {
                            children: [arg('num', '<360-4096>', 'size of the key modulus', { min: 360, max: 4096, run: ({ args }) => this.genRsa(Number(args[0]), false) })],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      kw('line', 'Configure a terminal line', {
        children: [
          kw('vty', 'Virtual terminal', {
            children: [
              arg('num', '<0-15>', 'First Line number', {
                min: 0,
                max: 15,
                children: [arg('num', '<1-15>', 'Last Line number', { min: 1, max: 15, run: () => this.enterLine('vty') })],
                run: () => this.enterLine('vty'),
              }),
            ],
          }),
          kw('console', 'Primary terminal line', {
            children: [arg('num', '<0-0>', 'First Line number', { min: 0, max: 0, run: () => this.enterLine('con') })],
          }),
        ],
      }),
      kw('service', 'Modify use of network based services', {
        children: [kw('password-encryption', 'Encrypt system passwords', { run: ({ negate }) => void (d.servicePasswordEncryption = !negate) })],
      }),
      kw('banner', 'Define a login banner', {
        children: [kw('motd', 'Set Message of the Day banner', { children: [arg('line', 'LINE', 'c banner-text c, where c is a delimiting character', { run: ({ args, negate }) => void (d.bannerMotd = negate ? undefined : args[0].replace(/^(\S)(.*)\1$/, '$2').replace(/^[#^$%]|[#^$%]$/g, '')) })] })],
      }),
      kw('ntp', 'Configure NTP', {
        children: [kw('server', 'Configure NTP server', { children: [arg('ip', 'A.B.C.D', 'IP address of peer', { run: ({ args, negate }) => void (d.ntpServers = negate ? d.ntpServers.filter((s) => s !== args[0]) : [...new Set([...d.ntpServers, args[0]])]) })] })],
      }),
      kw('logging', 'Modify message logging facilities', {
        children: [
          kw('trap', 'Set syslog server logging level', {
            children: [
              arg('word', '<0-7> or a name', 'Logging severity level', {
                run: ({ args, negate }) => {
                  const level = /^[0-7]$/.test(args[0]) ? Number(args[0]) : show.LOG_LEVELS.findIndex((l) => l.startsWith(args[0].toLowerCase()));
                  if (level < 0) return [INVALID];
                  d.loggingTrap = negate ? undefined : level;
                },
              }),
            ],
          }),
          kw('host', 'Set syslog server IP address and parameters', { children: [arg('ip', 'A.B.C.D', 'IP address of the syslog server', { run: ({ args, negate }) => void (d.loggingHosts = negate ? d.loggingHosts.filter((s) => s !== args[0]) : [...new Set([...d.loggingHosts, args[0]])]) })] }),
        ],
      }),
      kw('cdp', 'Global CDP configuration subcommands', { children: [kw('run', 'Enable CDP', { run: () => [] })] }),
      kw('lldp', 'Global LLDP configuration subcommands', { children: [kw('run', 'Enable LLDP', { run: () => [] })] }),
      end,
      kw('exit', 'Exit from configure mode', { run: () => void (this.mode = 'priv') }),
    ];

    // ----- interface config -----
    const ifTree: CmdNode[] = [
      kw('shutdown', 'Shutdown the selected interface', {
        run: ({ negate }) =>
          this.forIfaces((i) => {
            const was = i.shutdown;
            i.shutdown = !negate;
            if (was !== i.shutdown && isPhysical(i)) {
              return [`%LINK-5-CHANGED: Interface ${i.name}, changed state to ${i.shutdown ? 'administratively down' : d.connected.includes(i.name) ? 'up' : 'down'}`];
            }
          }),
      }),
      kw('description', 'Interface specific description', {
        run: ({ negate }) => this.forIfaces((i) => void (negate && (i.description = undefined))),
        children: [arg('line', 'LINE', 'Up to 240 characters describing this interface', { run: ({ args, negate }) => this.forIfaces((i) => void (i.description = negate ? undefined : args[0])) })],
      }),
      kw('ip', 'Interface Internet Protocol config commands', {
        children: [
          kw('address', 'Set the IP address of an interface', {
            run: ({ negate }) => (negate ? this.forIfaces((i) => void (i.ip = undefined)) : ['% Incomplete command.']),
            children: [
              arg('ip', 'A.B.C.D', 'IP address', {
                children: [
                  arg('mask', 'A.B.C.D', 'IP subnet mask', {
                    run: ({ args, negate }) => {
                      if (this.ifaces.length !== 1) return ['% IP addresses can only be set on one interface at a time'];
                      const i = d.interfaces[this.ifaces[0]];
                      if (isSwitch && !i.name.startsWith('Vlan')) return [INVALID, '(On a Layer 2 switch, IP addresses go on a VLAN interface, e.g. "interface vlan 1".)'];
                      if (negate) {
                        i.ip = undefined;
                        return [];
                      }
                      return this.setIp(i, args[0], args[1]);
                    },
                  }),
                ],
              }),
              kw('dhcp', 'IP Address negotiated via DHCP', { run: ({ negate }) => this.forIfaces((i) => void (i.ip = negate ? undefined : 'dhcp')) }),
            ],
          }),
          kw('helper-address', 'Specify a destination address for UDP broadcasts', {
            children: [arg('ip', 'A.B.C.D', 'IP destination address', { run: ({ args, negate }) => this.forIfaces((i) => void (i.helper = negate ? i.helper.filter((h) => h !== args[0]) : [...new Set([...i.helper, args[0]])])) })],
          }),
          kw('access-group', 'Specify access control for packets', {
            children: [
              arg('word', 'WORD', 'Access-list name or number', {
                children: (['in', 'out'] as const).map((dir) =>
                  kw(dir, `${dir === 'in' ? 'inbound' : 'outbound'} packets`, {
                    run: ({ args, negate }) => this.forIfaces((i) => void (i.accessGroup[dir] = negate ? undefined : args[0])),
                  }),
                ),
              }),
            ],
          }),
          kw('nat', 'NAT interface commands', {
            children: (['inside', 'outside'] as const).map((side) =>
              kw(side, `${side === 'inside' ? 'Inside' : 'Outside'} interface for address translation`, {
                run: ({ negate }) => this.forIfaces((i) => void (i.natSide = negate ? undefined : side)),
              }),
            ),
          }),
          kw('ospf', 'OSPF interface commands', {
            children: [
              arg('num', '<1-65535>', 'Process ID', {
                min: 1,
                max: 65535,
                children: [
                  kw('area', 'Set the OSPF area ID', {
                    children: [
                      arg('num', '<0-4294967295>', 'OSPF area ID as a decimal value', {
                        run: ({ args, negate }) =>
                          this.forIfaces((i) => {
                            i.ospf = negate ? undefined : { pid: Number(args[0]), area: Number(args[1]) };
                            if (!negate && !d.ospf.find((p) => p.pid === Number(args[0]))) {
                              d.ospf.push({ pid: Number(args[0]), networks: [], passive: [], passiveDefault: false, defaultOriginate: false });
                            }
                          }),
                      }),
                    ],
                  }),
                ],
              }),
              kw('cost', 'Interface cost', {
                children: [arg('num', '<1-65535>', 'Cost', { min: 1, max: 65535, run: ({ args, negate }) => this.forIfaces((i) => void (i.ospfCost = negate ? undefined : Number(args[0]))) })],
              }),
            ],
          }),
          ...(isSwitch
            ? [
                kw('dhcp', 'DHCP', {
                  children: [kw('snooping', 'DHCP Snooping', { children: [kw('trust', 'DHCP Snooping trust config', { run: ({ negate }) => this.forIfaces((i) => void (i.dhcpSnoopingTrust = !negate)) })] })],
                }),
              ]
            : []),
        ],
      }),
      kw('ipv6', 'IPv6 interface subcommands', {
        children: [kw('address', 'Configure IPv6 address on interface', { children: [arg('line', 'X:X:X:X::X/<0-128>', 'IPv6 prefix', { run: ({ args, negate }) => this.setIpv6(args[0], negate) })] })],
      }),
      kw('speed', 'Configure speed operation.', { children: [arg('word', 'WORD', '10, 100, 1000 or auto', { run: () => [] })] }),
      kw('duplex', 'Configure duplex operation.', { children: [arg('word', 'WORD', 'auto, full or half', { run: () => [] })] }),
      ...(isSwitch
        ? [
            kw('switchport', 'Set switching mode characteristics', {
              children: [
                kw('mode', 'Set trunking mode of the interface', {
                  children: [
                    kw('access', 'Set trunking mode to ACCESS unconditionally', { run: ({ negate }) => this.setMode(negate ? undefined : 'access') }),
                    kw('trunk', 'Set trunking mode to TRUNK unconditionally', { run: ({ negate }) => this.setMode(negate ? undefined : 'trunk') }),
                    kw('dynamic', 'Set trunking mode to dynamically negotiate access or trunk mode', {
                      children: [
                        kw('auto', 'Set trunking mode dynamic negotiation parameter to AUTO', { run: () => this.setMode('dynamic auto') }),
                        kw('desirable', 'Set trunking mode dynamic negotiation parameter to DESIRABLE', { run: () => this.setMode('dynamic desirable') }),
                      ],
                    }),
                  ],
                }),
                kw('access', 'Set access mode characteristics of the interface', {
                  children: [
                    kw('vlan', 'Set VLAN when interface is in access mode', {
                      children: [
                        arg('num', '<1-4094>', 'VLAN ID of the VLAN when this port is in access mode', {
                          min: 1,
                          max: 4094,
                          run: ({ args, negate }) => {
                            const v = negate ? 1 : Number(args[0]);
                            const out: string[] = [];
                            if (!d.vlans[v]) {
                              d.vlans[v] = { name: `VLAN${String(v).padStart(4, '0')}` };
                              out.push(`% Access VLAN does not exist. Creating vlan ${v}`);
                            }
                            this.forIfaces((i) => void (i.accessVlan = v));
                            return out;
                          },
                        }),
                      ],
                    }),
                  ],
                }),
                kw('trunk', 'Set trunking characteristics of the interface', {
                  children: [
                    kw('encapsulation', 'Set trunking encapsulation when interface is in trunking mode', {
                      children: [kw('dot1q', 'Interface uses only 802.1q trunking encapsulation when trunking', { run: ({ negate }) => this.forIfaces((i) => void (i.trunkEncap = negate ? undefined : 'dot1q')) })],
                    }),
                    kw('native', 'Set trunking native characteristics when interface is in trunking mode', {
                      children: [kw('vlan', 'Set native VLAN when interface is in trunking mode', { children: [arg('num', '<1-4094>', 'VLAN ID of the native VLAN when this port is in trunking mode', { min: 1, max: 4094, run: ({ args, negate }) => this.forIfaces((i) => void (i.nativeVlan = negate ? 1 : Number(args[0]))) })] })],
                    }),
                    kw('allowed', 'Set allowed VLAN characteristics when interface is in trunking mode', {
                      children: [
                        kw('vlan', 'Set allowed VLANs when interface is in trunking mode', {
                          children: [
                            arg('line', 'WORD', 'VLAN IDs of the allowed VLANs, e.g. 10,20 or add 30', {
                              run: ({ args, negate }) =>
                                this.forIfaces((i) => {
                                  if (negate) {
                                    i.allowedVlans = undefined;
                                    return;
                                  }
                                  const m = args[0].match(/^(add|remove)\s+(.+)$/i);
                                  if (m) {
                                    const cur = new Set(parseVlanList(i.allowedVlans ?? '') ?? []);
                                    for (const v of parseVlanList(m[2]) ?? []) {
                                      if (m[1].toLowerCase() === 'add') cur.add(v);
                                      else cur.delete(v);
                                    }
                                    i.allowedVlans = [...cur].sort((a, b) => a - b).join(',');
                                  } else if (args[0].toLowerCase() === 'all') i.allowedVlans = undefined;
                                  else if (parseVlanList(args[0])) i.allowedVlans = args[0].replace(/\s/g, '');
                                  else return [INVALID];
                                }),
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                kw('nonegotiate', 'Device will not engage in negotiation protocol on this interface', { run: ({ negate }) => this.forIfaces((i) => void (i.nonegotiate = !negate)) }),
                kw('port-security', 'Security related command', {
                  run: ({ negate }) =>
                    this.forIfaces((i) => {
                      if (!negate) {
                        const err = this.requireAccess(i);
                        if (err) return err;
                      }
                      i.portSecurity = { max: 1, violation: 'shutdown', sticky: false, ...i.portSecurity, enabled: !negate };
                    }),
                  children: [
                    kw('maximum', 'Max secure addresses', {
                      children: [arg('num', '<1-132>', 'Maximum addresses', { min: 1, max: 132, run: ({ args, negate }) => this.portSec({ max: negate ? 1 : Number(args[0]) }) })],
                    }),
                    kw('violation', 'Security violation mode', {
                      children: (['protect', 'restrict', 'shutdown'] as Violation[]).map((v) =>
                        kw(v, `Security violation ${v} mode`, { run: ({ negate }) => this.portSec({ violation: negate ? 'shutdown' : v }) }),
                      ),
                    }),
                    kw('mac-address', 'Secure mac address', {
                      children: [kw('sticky', 'Configure dynamic secure addresses as sticky', { run: ({ negate }) => this.portSec({ sticky: !negate }) })],
                    }),
                  ],
                }),
              ],
            }),
            kw('channel-group', 'Etherchannel/port bundling configuration', {
              run: ({ negate }) => (negate ? this.forIfaces((i) => void (i.channelGroup = undefined)) : ['% Incomplete command.']),
              children: [
                arg('num', '<1-6>', 'Channel group number', {
                  min: 1,
                  max: 6,
                  children: [
                    kw('mode', 'Etherchannel Mode of the interface', {
                      children: (['active', 'passive', 'on', 'desirable', 'auto'] as ChannelMode[]).map((m) =>
                        kw(m, { active: 'Enable LACP unconditionally', passive: 'Enable LACP only if a LACP device is detected', on: 'Enable Etherchannel only', desirable: 'Enable PAgP unconditionally', auto: 'Enable PAgP only if a PAgP device is detected' }[m], {
                          run: ({ args, negate }) => {
                            if (negate) return this.forIfaces((i) => void (i.channelGroup = undefined));
                            const id = Number(args[0]);
                            const po = `Port-channel${id}`;
                            const isNew = !d.interfaces[po];
                            ensureIface(d, po);
                            this.forIfaces((i) => void (i.channelGroup = { id, mode: m }));
                            return isNew ? [`Creating a port-channel interface Port-channel ${id}`] : [];
                          },
                        }),
                      ),
                    }),
                  ],
                }),
              ],
            }),
            kw('spanning-tree', 'Spanning Tree Subsystem', {
              children: [
                kw('portfast', 'Portfast options for the interface', { run: ({ negate }) => this.forIfaces((i) => void (i.portfast = !negate)) }),
                kw('bpduguard', "Don't accept BPDUs on this interface", { children: [kw('enable', 'Enable BPDU guard for this interface', { run: ({ negate }) => this.forIfaces((i) => void (i.bpduguard = !negate)) })] }),
              ],
            }),
          ]
        : [
            kw('encapsulation', 'Set encapsulation type for an interface', {
              children: [
                kw('dot1Q', 'IEEE 802.1Q Virtual LAN', {
                  children: [
                    arg('num', '<1-4094>', 'IEEE 802.1Q VLAN ID', {
                      min: 1,
                      max: 4094,
                      run: ({ args, negate }) => this.encap(Number(args[0]), false, negate),
                      children: [kw('native', 'Make this as native vlan', { run: ({ args, negate }) => this.encap(Number(args[0]), true, negate) })],
                    }),
                  ],
                }),
              ],
            }),
          ]),
      kw('interface', 'Select an interface to configure', { children: (config.find((n) => n.kw === 'interface')!.children ?? []) }),
      exitSub,
      end,
    ];

    const vlan: CmdNode[] = [
      kw('name', 'Ascii name of the VLAN', {
        children: [
          arg('word', 'WORD', 'The ascii name for the VLAN', {
            run: ({ args, negate }) => {
              for (const v of this.vlanIds) if (d.vlans[v]) d.vlans[v].name = negate ? `VLAN${String(v).padStart(4, '0')}` : args[0].slice(0, 32);
            },
          }),
        ],
      }),
      exitSub,
      end,
    ];

    const proc = () => d.ospf.find((p) => p.pid === this.ospfPid)!;
    const router: CmdNode[] = [
      kw('router-id', 'router-id for this OSPF process', {
        run: ({ negate }) => void (negate && (proc().routerId = undefined)),
        children: [arg('ip', 'A.B.C.D', 'OSPF router-id in IP address format', { run: ({ args, negate }) => void (proc().routerId = negate ? undefined : args[0]) })],
      }),
      kw('network', 'Enable routing on an IP network', {
        children: [
          arg('ip', 'A.B.C.D', 'Network number', {
            children: [
              arg('ip', 'A.B.C.D', 'OSPF wild card bits', {
                children: [
                  kw('area', 'Set the OSPF area ID', {
                    children: [
                      arg('num', '<0-4294967295>', 'OSPF area ID as a decimal value', {
                        run: ({ args, negate }) => {
                          const p = proc();
                          const network = intToIp((ipToInt(args[0]) & ~ipToInt(args[1])) >>> 0);
                          p.networks = p.networks.filter((n) => !(n.network === network && n.wildcard === args[1]));
                          if (!negate) p.networks.push({ network, wildcard: args[1], area: Number(args[2]) });
                        },
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      kw('passive-interface', 'Suppress routing updates on an interface', {
        children: [
          kw('default', 'Suppress routing updates on all interfaces', { run: ({ negate }) => void (proc().passiveDefault = !negate) }),
          arg('iface', 'WORD', 'Interface name', {
            run: ({ args, negate }) => {
              const p = proc();
              p.passive = negate ? p.passive.filter((x) => x !== args[0]) : [...new Set([...p.passive, args[0]])];
            },
          }),
        ],
      }),
      kw('default-information', 'Control distribution of default information', {
        children: [kw('originate', 'Distribute a default route', { run: ({ negate }) => void (proc().defaultOriginate = !negate) })],
      }),
      kw('auto-cost', 'Calculate OSPF interface cost according to bandwidth', {
        children: [kw('reference-bandwidth', "Use reference bandwidth method to assign OSPF cost", { children: [arg('num', '<1-4294967>', 'The reference bandwidth in terms of Mbits per second', { run: () => [] })] })],
      }),
      exitSub,
      end,
    ];

    const lineRef = () => d.lines[this.lineKey];
    const line: CmdNode[] = [
      kw('password', 'Set a password', {
        run: ({ negate }) => void (negate && (lineRef().password = undefined)),
        children: [arg('line', 'LINE', 'The UNENCRYPTED (cleartext) line password', { run: ({ args }) => void (lineRef().password = args[0]) })],
      }),
      kw('login', 'Enable password checking', {
        run: ({ negate }) => void (lineRef().login = negate ? undefined : 'line'),
        children: [kw('local', 'Local password checking', { run: ({ negate }) => void (lineRef().login = negate ? undefined : 'local') })],
      }),
      kw('transport', 'Define transport protocols for line', {
        children: [
          kw('input', 'Define which protocols to use when connecting to the terminal server', {
            children: (['ssh', 'telnet', 'all', 'none'] as const).map((t) =>
              kw(t, `${t.toUpperCase()} protocol`, {
                run: ({ negate }) => void (lineRef().transport = negate ? undefined : t),
                children: t === 'ssh' || t === 'telnet' ? [kw(t === 'ssh' ? 'telnet' : 'ssh', 'Also allow this protocol', { run: () => void (lineRef().transport = 'ssh telnet') })] : [],
              }),
            ),
          }),
        ],
      }),
      kw('exec-timeout', 'Set the EXEC timeout', {
        children: [arg('num', '<0-35791>', 'Timeout in minutes', { min: 0, max: 35791, run: ({ args }) => void (lineRef().execTimeout = `${args[0]} 0`), children: [arg('num', '<0-2147483>', 'Timeout in seconds', { run: ({ args }) => void (lineRef().execTimeout = `${args[0]} ${args[1]}`) })] })],
      }),
      kw('logging', 'Modify message logging facilities', { children: [kw('synchronous', 'Synchronized message output', { run: () => [] })] }),
      exitSub,
      end,
    ];

    const pool = () => d.dhcp.pools[this.poolName];
    const dhcp: CmdNode[] = [
      kw('network', 'Network number and mask', {
        children: [arg('ip', 'A.B.C.D', 'Network number in dotted-decimal notation', { children: [arg('mask', 'A.B.C.D', 'Network mask', { run: ({ args, negate }) => void (pool().network = negate ? undefined : { addr: args[0], mask: args[1] }) })] })],
      }),
      kw('default-router', 'Default routers', { children: [arg('ip', 'A.B.C.D', 'Router\'s IP address', { run: ({ args, negate }) => void (pool().defaultRouter = negate ? undefined : args[0]) })] }),
      kw('dns-server', 'DNS servers', { children: [arg('ip', 'A.B.C.D', 'Server\'s IP address', { run: ({ args, negate }) => void (pool().dns = negate ? undefined : args[0]) })] }),
      kw('domain-name', 'Domain name', { children: [arg('word', 'WORD', 'Domain name', { run: ({ args, negate }) => void (pool().domain = negate ? undefined : args[0]) })] }),
      kw('lease', 'Address lease time', { children: [arg('line', 'LINE', 'Days [hours] [minutes] or infinite', { run: () => [] })] }),
      exitSub,
      end,
    ];

    const nacl: CmdNode[] = [
      ...(['permit', 'deny'] as const).map((a) =>
        kw(a, `Specify packets to ${a === 'permit' ? 'forward' : 'reject'}`, {
          children: [arg('line', 'LINE', 'Source (standard) or protocol source destination (extended)', { run: ({ args }) => this.addAclEntry(this.aclName, [a, ...tokenize(args[0])]) })],
        }),
      ),
      kw('remark', 'Access list entry comment', {
        children: [arg('line', 'LINE', 'Comment up to 100 characters', { run: ({ args }) => this.addAclEntry(this.aclName, ['remark', args[0]]) })],
      }),
      exitSub,
      end,
    ];

    return { user, priv, config, if: ifTree, vlan, router, line, dhcp, nacl };
  }

  // ---------- command implementations ----------

  private ipRoute({ args, negate }: RunCtx): string[] {
    const [net, mask, hop, ad] = args;
    const prefix = maskToPrefix(mask);
    if (subnetInfo(net, prefix).network !== net) return ['%Inconsistent address and mask'];
    const d = this.d;
    if (negate) {
      d.routes = d.routes.filter((r) => !(r.network === net && r.mask === mask && (!hop || r.nextHop === hop)));
      return [];
    }
    d.routes = d.routes.filter((r) => !(r.network === net && r.mask === mask && r.nextHop === hop));
    d.routes.push({ network: net, mask, nextHop: hop, ad: ad ? Number(ad) : 1 });
    return [];
  }

  private natDynamic(acl: string, target: { iface?: string; pool?: string }, overload: boolean, negate: boolean): string[] {
    const d = this.d;
    d.nat.rules = d.nat.rules.filter((r) => !(r.kind === 'dynamic' && r.acl === acl));
    if (negate) return [];
    if (target.pool && !d.nat.pools[target.pool]) return [`%Pool ${target.pool} not found`];
    d.nat.rules.push({ kind: 'dynamic', acl, ...target, overload });
    return [];
  }

  private dhcpExclude(start: string, end: string, negate: boolean): string[] {
    const d = this.d;
    d.dhcp.excluded = d.dhcp.excluded.filter((e) => !(e.start === start && e.end === end));
    if (!negate) d.dhcp.excluded.push({ start, end });
    return [];
  }

  private addAclEntry(name: string, tokens: string[]): string[] {
    const d = this.d;
    const n = /^\d+$/.test(name) ? Number(name) : null;
    const type = n !== null ? (isStandardNumber(n) ? 'standard' : isExtendedNumber(n) ? 'extended' : null) : d.acls[name]?.type;
    if (!type) return ['% Invalid access list number'];
    const acl = (d.acls[name] ??= { name, type, entries: [] });
    const seq = (acl.entries[acl.entries.length - 1]?.seq ?? 0) + 10;
    if (tokens[0]?.toLowerCase() === 'remark') {
      acl.entries.push({ seq, action: 'permit', src: {}, remark: tokens.slice(1).join(' ') });
      return [];
    }
    const entry = parseAclEntry(tokens, type, seq);
    if (!entry) {
      if (!acl.entries.length) delete d.acls[name];
      return [INVALID, type === 'standard' ? '(Standard ACLs: permit|deny any | host A.B.C.D | A.B.C.D wildcard)' : '(Extended ACLs: permit|deny ip|tcp|udp|icmp <source> <destination> [eq port])'];
    }
    acl.entries.push(entry);
    return [];
  }

  private genRsa(bits: number, prompted: boolean): string[] {
    const d = this.d;
    if (d.hostname === 'Router' || d.hostname === 'Switch') return [`% Please define a hostname other than ${d.hostname}.`];
    if (!d.domainName) return ['% Please define a domain-name first.'];
    d.rsaKeyBits = bits;
    return [
      `The name for the keys will be: ${d.hostname}.${d.domainName}`,
      ...(prompted ? ['Choose the size of the key modulus in the range of 360 to 4096 for your', '  General Purpose Keys. Choosing a key modulus greater than 512 may take', '  a few minutes.', '', `How many bits in the modulus [512]: ${bits}`] : []),
      `% Generating ${bits} bit RSA keys, keys will be non-exportable...`,
      '[OK]',
      '%SSH-5-ENABLED: SSH 1.99 has been enabled',
    ];
  }

  private enterLine(key: 'con' | 'vty'): void {
    this.lineKey = key;
    this.mode = 'line';
  }

  private setMode(mode: SwitchportMode | undefined): string[] {
    return this.forIfaces((i) => {
      i.mode = mode;
      if (mode !== 'access' && i.portSecurity?.enabled) i.portSecurity.enabled = false;
    });
  }

  private portSec(patch: Partial<{ max: number; violation: Violation; sticky: boolean }>): string[] {
    return this.forIfaces((i) => {
      const err = this.requireAccess(i);
      if (err) return err;
      i.portSecurity = { enabled: false, max: 1, violation: 'shutdown', sticky: false, ...i.portSecurity, ...patch };
    });
  }

  private encap(vlan: number, native: boolean, negate: boolean): string[] {
    return this.forIfaces((i) => {
      if (!i.name.includes('.')) return ['% Configuring encapsulation on a physical interface: use a subinterface, e.g. "interface g0/0.10"'];
      i.encapsulation = negate ? undefined : { vlan, native };
    });
  }

  private stpPriority(vlans: string, priority: number | null): string[] {
    const ids = parseVlanList(vlans);
    if (!ids) return ['% Bad VLAN list'];
    if (priority !== null && priority % 4096) return ['% Bridge Priority must be in increments of 4096.', '% Allowed values are:', ...[0, 4, 8, 12].map((r) => `  ${[0, 1, 2, 3].map((c) => String((r + c) * 4096).padEnd(6)).join('')}`)];
    for (const v of ids) {
      if (priority === null) delete this.d.stpPriority[v];
      else this.d.stpPriority[v] = priority;
    }
    this.d.stpRootPrimary = this.d.stpRootPrimary.filter((v) => !ids.includes(v));
    return [];
  }

  private setIpv6(text: string, negate: boolean): string[] {
    const local = /^(\S+)\s+link-local$/i.exec(text.trim());
    const addr = local ? parseV6(local[1]) : parseV6Prefix(text);
    if (!addr) return [INVALID, '(Write the address with its prefix length, for example 2001:db8:1:1::1/64.)'];
    if (local && !/^FE[89AB]/.test(addr)) return ['% Invalid link-local address'];
    return this.forIfaces((i) => {
      const rest = (i.ipv6 ?? []).filter((a) => a !== addr && !(local && !a.includes('/')));
      i.ipv6 = negate ? rest : [...rest, addr];
    });
  }

  private ipv6Route({ args, negate }: RunCtx): string[] {
    const prefix = parseV6Prefix(args[0]);
    const nextHop = parseV6(args[1]);
    if (!prefix || !nextHop) return [INVALID];
    const net = v6Net(prefix);
    if (net !== prefix) return ['% Invalid prefix: host bits are set', `(The network is ${net}.)`];
    this.d.ipv6Routes = this.d.ipv6Routes.filter((r) => r.prefix !== net || r.nextHop !== nextHop);
    if (!negate) this.d.ipv6Routes.push({ prefix: net, nextHop, ad: Number(args[2] ?? 1) });
    return [];
  }

  /** Names of interfaces as shown to the user in the editor ("Gi0/1"). */
  static short = shortIfName;
}
