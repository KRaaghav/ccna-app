import { IosSession } from '../src/lib/ios/cli';

const dev = (kind: 'router' | 'switch', ...cmds: string[]) => {
  const s = new IosSession({ kind, hostname: 'X' });
  ['enable', 'conf t', ...cmds].forEach((c) => s.execute(c));
  return s;
};

describe('IPv6', () => {
  const r = dev('router', 'ipv6 unicast-routing', 'int g0/0', 'ipv6 address 2001:db8:1:12::1/64', 'no shut', 'ipv6 route 2001:db8:1:2::/64 2001:db8:1:12::2', 'end');
  it('shows addresses and routes', () => {
    expect(r.execute('show ipv6 int brief').join('\n')).toMatch(/GigabitEthernet0\/0\s+\[up\/up\]\n {4}FE80::\S+\n {4}2001:DB8:1:12::1\n/);
    expect(r.execute('show ipv6 route').join('\n')).toMatch(/S {3}2001:DB8:1:2::\/64 \[1\/0\]\n {5}via 2001:DB8:1:12::2/);
    expect(r.execute('show run').join('\n')).toMatch(/ipv6 route 2001:DB8:1:2::\/64 2001:DB8:1:12::2/);
  });
  it('pings what it can reach and nothing else', () => {
    expect(r.execute('ping 2001:db8:1:2::50').join()).toMatch(/!!!!!/);
    expect(r.execute('ping 2001:db8:9::1').join()).toMatch(/\.\.\.\.\./);
    expect(r.execute('ping 2001:::1').join()).toMatch(/Unrecognized host/);
    expect(r.execute('ping 10.0.0.300').join()).toMatch(/Unrecognized host/);
  });
  it('refuses bad addresses and takes settings back', () => {
    const s = dev('router', 'int g0/0');
    expect(s.execute('ipv6 address 2001:db8::1').join()).toMatch(/Invalid input/);
    expect(s.execute('ipv6 address 2001:db8::1/64')).toEqual([]);
    expect(s.execute('ipv6 address fe80::1 link-local')).toEqual([]);
    expect(s.d.interfaces['GigabitEthernet0/0'].ipv6).toEqual(['2001:DB8::1/64', 'FE80::1']);
    s.execute('no ipv6 address 2001:db8::1/64');
    expect(s.d.interfaces['GigabitEthernet0/0'].ipv6).toEqual(['FE80::1']);
    expect(s.execute('ipv6 route 2001:db8::5/64 2001:db8::2').join()).toMatch(/host bits/);
  });
});

describe('spanning tree', () => {
  it('shows the priority with the VLAN number added', () => {
    const s = dev('switch', 'vlan 10', 'exit', 'int g0/1', 'switchport mode trunk', 'exit', 'spanning-tree vlan 10 root primary', 'end');
    expect(s.execute('show spanning-tree').join('\n')).toMatch(/VLAN0010[\s\S]*24586 {2}\(priority 24576 sys-id-ext 10\)\n\s+This bridge is the root/);
    expect(s.execute('show spanning-tree').join('\n')).toMatch(/VLAN0001[\s\S]*32769/);
  });
  it('only takes multiples of 4096, and the last setting wins', () => {
    const s = dev('switch', 'spanning-tree vlan 1 root primary');
    expect(s.execute('spanning-tree vlan 1 priority 5000').join()).toMatch(/increments of 4096/);
    s.execute('spanning-tree vlan 1 priority 8192');
    expect(s.execute('do show spanning-tree').join()).toMatch(/8193/);
    s.execute('spanning-tree vlan 1 root secondary');
    expect(s.execute('do show spanning-tree').join()).toMatch(/28673/);
    s.execute('no spanning-tree vlan 1 priority 0');
    expect(s.execute('do show spanning-tree').join()).toMatch(/32769/);
  });
});

test('logging levels by name or number', () => {
  const s = dev('router', 'logging host 10.0.0.9', 'logging trap err');
  expect(s.execute('do show logging').join('\n')).toMatch(/level errors\n.*10\.0\.0\.9/);
  s.execute('logging trap 4');
  expect(s.d.loggingTrap).toBe(4);
  expect(s.execute('logging trap banana').join()).toMatch(/Invalid/);
});
