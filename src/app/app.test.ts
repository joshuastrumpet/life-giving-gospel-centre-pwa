import { describe, expect, it } from 'vitest';
import { moveFor, parseHash } from './navigation';
import { parseSettings, resolveTheme } from './settings';

describe('navigation', () => {
  it('reads the tab from the address and falls back to Home', () => {
    expect(parseHash('#/media')).toEqual({ tab: 'media' });
    expect(parseHash('')).toEqual({ tab: 'home' });
    expect(parseHash('#/unknown')).toEqual({ tab: 'home' });
    expect(parseHash('#/home/video/a_-1')).toEqual({ tab: 'home', overlay: { kind: 'video', id: 'a_-1' } });
    expect(parseHash('#/media/other/1')).toEqual({ tab: 'media' });
  });
  it('keeps at most one tab above Home, like Android', () => {
    expect(moveFor('home', 'media', false)).toBe('push');
    expect(moveFor('media', 'apps', true)).toBe('replace');
    expect(moveFor('apps', 'home', true)).toBe('back');
    expect(moveFor('apps', 'home', false)).toBe('replace');
    expect(moveFor('more', 'more', true)).toBe('none');
  });
});

describe('settings', () => {
  it('uses the Android defaults when nothing valid is saved', () => {
    const defaults = { theme: 'system', textSize: 'default' };
    for (const raw of [null, 'not json', '5', '{"theme":"pink","textSize":"toString"}']) {
      expect(parseSettings(raw)).toEqual(defaults);
    }
  });
  it('keeps valid saved choices', () => {
    expect(parseSettings('{"theme":"sepia","textSize":"large"}')).toEqual({ theme: 'sepia', textSize: 'large' });
  });
  it('follows the phone only in System mode', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('sepia', true)).toBe('sepia');
  });
});
