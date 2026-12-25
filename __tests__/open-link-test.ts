import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { openLink } from '../src/lib/openLink';

jest.mock('expo-linking', () => ({ openURL: jest.fn(async () => true) }));

const os = Platform.OS;
const g = globalThis as unknown as { window: { open?: unknown } };
const open = g.window.open;
afterEach(() => {
  Platform.OS = os;
  g.window.open = open;
  jest.clearAllMocks();
});

test('in a browser, links open a new tab so the current quiz stays put', async () => {
  Platform.OS = 'web';
  g.window.open = jest.fn();
  await openLink('https://example.com/');
  expect(g.window.open).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener');
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test('on a phone, links open in the browser app', async () => {
  Platform.OS = 'ios';
  await openLink('https://example.com/');
  expect(Linking.openURL).toHaveBeenCalledWith('https://example.com/');
});
