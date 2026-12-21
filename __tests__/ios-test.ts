import { aclEntryText, endpointMatches, parseAclEntry } from '../src/lib/ios/acl';
import { IosSession, parseVlanList } from '../src/lib/ios/cli';
import { connectedRoutes, ospfInterfaces, ospfRouterId } from '../src/lib/ios/device';
import { expandRange, normalizeIfName } from '../src/lib/ios/ifnames';
import { runningConfig, showIpIntBrief, showVlanBrief } from '../src/lib/ios/show';

const run = (s: IosSession, ...lines: string[]) => lines.flatMap((l) => s.execute(l));

describe('interface names', () => {
  it('normalizes abbreviations', () => {
    expect(normalizeIfName('g0/1')).toBe('GigabitEthernet0/1');
    expect(normalizeIfName('Gig0/0.10')).toBe('GigabitEthernet0/0.10');
    expect(normalizeIfName('fa0/24')).toBe('FastEthernet0/24');
    expect(normalizeIfName('lo0')).toBe('Loopback0');
    expect(normalizeIfName('vlan10')).toBe('Vlan10');
    expect(normalizeIfName('po1')).toBe('Port-channel1');
    expect(normalizeIfName('s0/1/0')).toBe('Serial0/1/0');
    expect(normalizeIfName('xyz0/1')).toBeNull();
    expect(normalizeIfName('g')).toBeNull();
  });
  it('expands ranges', () => {
    expect(expandRange('f0/1 - 3')).toEqual(['FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3']);
    expect(expandRange('f0/1-2, g0/1')).toEqual(['FastEthernet0/1', 'FastEthernet0/2', 'GigabitEthernet0/1']);
    expect(expandRange('bogus')).toBeNull();
  });
  it('parses VLAN lists', () => {
    expect(parseVlanList('10,20,30-32')).toEqual([10, 20, 30, 31, 32]);
    expect(parseVlanList('0')).toBeNull();
    expect(parseVlanList('5000')).toBeNull();
  });
});

describe('parser and modes', () => {
  it('moves through modes with abbreviations', () => {
    const s = new IosSession({ kind: 'router' });
    expect(s.prompt()).toBe('Router>');
    run(s, 'en');
    expect(s.prompt()).toBe('Router#');
    run(s, 'conf t');
    expect(s.prompt()).toBe('Router(config)#');
    run(s, 'int g0/0');
    expect(s.prompt()).toBe('Router(config-if)#');
    run(s, 'exit', 'int gig 0/0.10');
    expect(s.prompt()).toBe('Router(config-subif)#');
    run(s, 'end');
    expect(s.prompt()).toBe('Router#');
    run(s, 'disable');
    expect(s.prompt()).toBe('Router>');
  });

  it('reports invalid, incomplete and ambiguous input', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'enable');
    const bad = s.execute('show ip interface brif');
    expect(bad[1]).toMatch(/Invalid input/);
    expect(bad[0].indexOf('^')).toBe('Router#show ip interface '.length);
    expect(s.execute('show ip')).toEqual(['% Incomplete command.']);
    expect(s.execute('c')[0]).toMatch(/Ambiguous/);
  });

  it('gives ? help and tab completion', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'enable');
    expect(s.execute('sh?')[0]).toContain('show');
    const help = s.execute('show ip ?').join('\n');
    expect(help).toMatch(/interface/);
    expect(help).toMatch(/route/);
    expect(s.complete('conf')).toBe('configure ');
    expect(s.complete('show ip int')).toBe('show ip interface ');
    expect(s.suggestions('show ip ')).toContain('route');
    run(s, 'conf t');
    expect(s.execute('hostname ?').join()).toMatch(/WORD/);
    expect(s.execute('ip route 10.0.0.0 255.0.0.0 ?').join('\n')).toMatch(/A\.B\.C\.D/);
  });

  it('runs global commands from inside sub-modes, and supports do', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'en', 'conf t', 'int g0/0', 'hostname R1');
    expect(s.prompt()).toBe('R1(config)#');
    expect(s.execute('do show ip int brief')[0]).toMatch(/Interface/);
  });
});

describe('router configuration', () => {
  it('configures interfaces, routes, OSPF', () => {
    const s = new IosSession({ kind: 'router', hostname: 'R1' });
    const out = run(
      s,
      'enable',
      'configure terminal',
      'interface g0/0',
      'ip address 192.168.1.1 255.255.255.0',
      'no shutdown',
      'interface loopback 0',
      'ip address 1.1.1.1 255.255.255.255',
      'exit',
      'ip route 0.0.0.0 0.0.0.0 192.168.1.254',
      'router ospf 1',
      'network 192.168.1.0 0.0.0.255 area 0',
      'end',
    );
    expect(out.join()).toMatch(/changed state to up/);
    expect(s.d.interfaces['GigabitEthernet0/0'].shutdown).toBe(false);
    expect(connectedRoutes(s.d).map((c) => `${c.network}/${c.prefix}`)).toEqual(expect.arrayContaining(['192.168.1.0/24', '1.1.1.1/32']));
    expect(ospfRouterId(s.d, 1)).toBe('1.1.1.1');
    expect(ospfInterfaces(s.d, 1)).toEqual([{ iface: 'GigabitEthernet0/0', area: 0 }]);
    const brief = showIpIntBrief(s.d).join('\n');
    expect(brief).toMatch(/GigabitEthernet0\/0\s+192\.168\.1\.1\s+YES manual up\s+up/);
    expect(brief).toMatch(/GigabitEthernet0\/1\s+unassigned\s+YES unset\s+administratively down down/);
    expect(s.execute('show ip route').join('\n')).toMatch(/S\*\s+0\.0\.0\.0\/0 \[1\/0\] via 192\.168\.1\.254/);
    expect(s.execute('ping 192.168.1.50').join()).toMatch(/!!!!!/);
    expect(s.execute('ping 8.8.8.8').join()).toMatch(/!!!!!/); // via default route
  });

  it('rejects bad addresses and overlaps', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'en', 'conf t', 'int g0/0');
    expect(s.execute('ip address 10.0.0.0 255.255.255.0')[0]).toMatch(/Bad mask/);
    run(s, 'ip address 10.0.0.1 255.255.255.0', 'int g0/1');
    expect(s.execute('ip address 10.0.0.2 255.255.255.0')[0]).toMatch(/overlaps/);
    expect(s.execute('ip route 10.1.1.1 255.255.255.0 10.0.0.2')[0]).toMatch(/Inconsistent/);
  });

  it('configures router-on-a-stick, NAT, DHCP, ACLs and SSH', () => {
    const s = new IosSession({ kind: 'router', hostname: 'R1' });
    run(
      s,
      'en',
      'conf t',
      'int g0/0.10',
      'encapsulation dot1q 10',
      'ip address 192.168.10.1 255.255.255.0',
      'ip nat inside',
      'int g0/1',
      'ip address 203.0.113.2 255.255.255.252',
      'ip nat outside',
      'no shut',
      'exit',
      'access-list 1 permit 192.168.10.0 0.0.0.255',
      'ip nat inside source list 1 interface g0/1 overload',
      'ip dhcp excluded-address 192.168.10.1 192.168.10.10',
      'ip dhcp pool LAN10',
      'network 192.168.10.0 255.255.255.0',
      'default-router 192.168.10.1',
      'dns-server 8.8.8.8',
      'exit',
      'ip access-list extended BLOCK-WEB',
      'deny tcp 192.168.10.0 0.0.0.255 any eq www',
      'permit ip any any',
      'exit',
      'ip domain-name lab.local',
      'crypto key generate rsa modulus 2048',
      'ip ssh version 2',
      'username admin secret Cisco123',
      'line vty 0 4',
      'login local',
      'transport input ssh',
      'end',
    );
    const d = s.d;
    expect(d.interfaces['GigabitEthernet0/0.10'].encapsulation).toEqual({ vlan: 10, native: false });
    expect(d.nat.rules).toEqual([{ kind: 'dynamic', acl: '1', iface: 'GigabitEthernet0/1', overload: true }]);
    expect(d.dhcp.pools.LAN10).toMatchObject({ defaultRouter: '192.168.10.1', network: { addr: '192.168.10.0', mask: '255.255.255.0' } });
    expect(d.acls['BLOCK-WEB'].entries.map(aclEntryText)).toEqual(['deny tcp 192.168.10.0 0.0.0.255 any eq www', 'permit ip any any']);
    expect(d.rsaKeyBits).toBe(2048);
    expect(d.lines.vty).toMatchObject({ login: 'local', transport: 'ssh' });
    const cfg = runningConfig(d).join('\n');
    expect(cfg).toMatch(/ip nat inside source list 1 interface GigabitEthernet0\/1 overload/);
    expect(cfg).toMatch(/line vty 0 4\n login local\n transport input ssh/);
  });

  it('needs hostname and domain for RSA keys', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'en', 'conf t');
    expect(s.execute('crypto key generate rsa')[0]).toMatch(/hostname other than Router/);
    run(s, 'hostname R1');
    expect(s.execute('crypto key generate rsa')[0]).toMatch(/domain-name/);
  });

  it('supports no commands', () => {
    const s = new IosSession({ kind: 'router' });
    run(s, 'en', 'conf t', 'ip route 10.0.0.0 255.0.0.0 192.168.1.1', 'no ip route 10.0.0.0 255.0.0.0 192.168.1.1');
    expect(s.d.routes).toEqual([]);
    run(s, 'int g0/0', 'no shutdown', 'shutdown');
    expect(s.d.interfaces['GigabitEthernet0/0'].shutdown).toBe(true);
  });
});

describe('switch configuration', () => {
  it('creates VLANs, access and trunk ports', () => {
    const s = new IosSession({ kind: 'switch', hostname: 'SW1' });
    const out = run(
      s,
      'en',
      'conf t',
      'vlan 10',
      'name SALES',
      'vlan 20',
      'name ENG',
      'exit',
      'interface range f0/1 - 2',
      'switchport mode access',
      'switchport access vlan 10',
      'int f0/3',
      'switchport access vlan 30',
      'int g0/1',
      'switchport mode trunk',
      'switchport trunk native vlan 99',
      'switchport trunk allowed vlan 10,20,99',
      'end',
    );
    expect(out.join()).toMatch(/Creating vlan 30/);
    expect(s.d.vlans[10].name).toBe('SALES');
    expect(s.d.interfaces['FastEthernet0/2'].accessVlan).toBe(10);
    const vb = showVlanBrief(s.d).join('\n');
    expect(vb).toMatch(/10\s+SALES\s+active\s+Fa0\/1, Fa0\/2/);
    expect(s.execute('show interfaces trunk').join('\n')).toMatch(/Gi0\/1\s+on\s+802\.1q\s+trunking\s+99/);
    expect(s.d.interfaces['GigabitEthernet0/1'].allowedVlans).toBe('10,20,99');
  });

  it('enforces access mode for port security', () => {
    const s = new IosSession({ kind: 'switch' });
    run(s, 'en', 'conf t', 'int f0/5');
    expect(s.execute('switchport port-security')[0]).toMatch(/dynamic port/);
    run(s, 'switchport mode access', 'switchport port-security', 'switchport port-security maximum 2', 'switchport port-security violation restrict', 'switchport port-security mac-address sticky');
    expect(s.d.interfaces['FastEthernet0/5'].portSecurity).toEqual({ enabled: true, max: 2, violation: 'restrict', sticky: true });
  });

  it('bundles EtherChannel', () => {
    const s = new IosSession({ kind: 'switch' });
    const out = run(s, 'en', 'conf t', 'int range g0/1 - 2', 'channel-group 1 mode active');
    expect(out.join()).toMatch(/Creating a port-channel/);
    expect(s.d.interfaces['Port-channel1']).toBeDefined();
    expect(s.execute('do show etherchannel summary').join('\n')).toMatch(/Po1\(SU\)\s+LACP\s+Gi0\/1\(P\) Gi0\/2\(P\)/);
  });

  it('only accepts IP addresses on SVIs', () => {
    const s = new IosSession({ kind: 'switch' });
    run(s, 'en', 'conf t', 'int f0/1');
    expect(s.execute('ip address 10.0.0.1 255.255.255.0')[0]).toMatch(/Invalid/);
    run(s, 'int vlan 1', 'ip address 10.0.0.1 255.255.255.0', 'no shut');
    expect(s.d.interfaces.Vlan1.ip).toEqual({ addr: '10.0.0.1', mask: '255.255.255.0' });
    expect(showIpIntBrief(s.d).join('\n')).toMatch(/Vlan1\s+10\.0\.0\.1\s+YES manual up\s+up/);
  });

  it('has no router-only commands', () => {
    const s = new IosSession({ kind: 'switch' });
    run(s, 'en', 'conf t');
    expect(s.execute('router ospf 1')[1]).toMatch(/Invalid/);
  });
});

describe('ACL parsing', () => {
  it('parses standard entries', () => {
    expect(parseAclEntry(['permit', 'any'], 'standard', 10)).toMatchObject({ action: 'permit', src: { any: true } });
    expect(parseAclEntry(['deny', 'host', '10.1.1.1'], 'standard', 10)?.src).toEqual({ addr: '10.1.1.1', wildcard: '0.0.0.0' });
    expect(parseAclEntry(['deny', '10.1.1.1'], 'standard', 10)?.src).toEqual({ addr: '10.1.1.1', wildcard: '0.0.0.0' });
    // host bits are cleared, like IOS does
    expect(parseAclEntry(['permit', '10.1.1.77', '0.0.0.255'], 'standard', 10)?.src).toEqual({ addr: '10.1.1.0', wildcard: '0.0.0.255' });
    expect(parseAclEntry(['permit', 'tcp', 'any', 'any'], 'standard', 10)).toBeNull();
  });
  it('parses extended entries with ports', () => {
    const e = parseAclEntry(['permit', 'tcp', '10.0.0.0', '0.0.0.255', 'host', '1.2.3.4', 'eq', '443'], 'extended', 10)!;
    expect(e.dst).toEqual({ addr: '1.2.3.4', wildcard: '0.0.0.0', port: 443 });
    expect(parseAclEntry(['deny', 'udp', 'any', 'any', 'eq', 'domain'], 'extended', 10)?.dst?.port).toBe(53);
    expect(parseAclEntry(['permit', 'ip', 'any'], 'extended', 10)).toBeNull();
    expect(parseAclEntry(['permit', 'icmp', 'any', 'any', 'eq', '80'], 'extended', 10)).toBeNull();
  });
  it('matches addresses', () => {
    expect(endpointMatches({ addr: '10.1.1.0', wildcard: '0.0.0.255' }, '10.1.1.99')).toBe(true);
    expect(endpointMatches({ addr: '10.1.1.0', wildcard: '0.0.0.255' }, '10.1.2.1')).toBe(false);
    expect(endpointMatches({ any: true }, '8.8.8.8')).toBe(true);
  });
});
