// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
const preferencesMock = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn()
}));
const systemBarsMock = vi.hoisted(() => ({ setStyle: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@capacitor/preferences', () => ({ Preferences: preferencesMock }));
vi.mock('@capacitor/core', () => ({ SystemBars: systemBarsMock, SystemBarsStyle: { Dark: 'DARK', Light: 'LIGHT' } }));
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { PreferencesService } from './preferences.service';

describe('PreferencesService', () => {
  let stored: string | null;
  beforeEach(() => {
    vi.restoreAllMocks();
    stored = null;
    systemBarsMock.setStyle.mockClear();
    preferencesMock.get.mockImplementation(async () => ({ key: 'himnario.preferences.v1', value: stored }));
    preferencesMock.set.mockImplementation(async ({ value }) => { stored = value; });
  });

  it('persists favorites, reading size, theme and recent hymns across service instances', async () => {
    const first = new PreferencesService();
    await first.load();
    await first.toggleFavorite('10-a');
    await first.patch({ fontSize: 30, theme: 'dark', readingFont: 'serif' });
    await first.remember('10-a');

    const second = new PreferencesService();
    await second.load();
    expect(second.value()).toEqual({ favorites: ['10-a'], recent: ['10-a'], fontSize: 30, theme: 'dark', readingFont: 'serif' });
    expect(second.readingFontFamily()).toBe('Georgia, "Times New Roman", serif');
    expect(document.documentElement.classList.contains('theme-dark')).toBe(true);
  });

  it('keeps usable defaults and reports persistence failures', async () => {
    preferencesMock.set.mockRejectedValueOnce(new Error('unavailable'));
    const service = new PreferencesService();
    await service.load();
    await service.patch({ fontSize: 26 });
    expect(service.value().fontSize).toBe(26);
    expect(service.persistenceWarning()).toBe(true);
  });

  it('sets native system bar icon contrast when the app theme changes', async () => {
    const service = new PreferencesService();
    await service.load();
    await service.patch({ theme: 'dark' });
    await service.patch({ theme: 'light' });

    expect(SystemBars.setStyle).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Light });
    expect(SystemBars.setStyle).toHaveBeenCalledWith({ style: SystemBarsStyle.Dark });
  });

  it('migrates stored preferences without a reading font to the system font', async () => {
    stored = JSON.stringify({ favorites: ['10-a'], recent: ['10-a'], fontSize: 28, theme: 'light' });
    const service = new PreferencesService();
    await service.load();
    expect(service.value().readingFont).toBe('system');
    expect(service.readingFontFamily()).toBe('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif');
  });

  it('replaces an unknown stored reading font with the system font', async () => {
    stored = JSON.stringify({ readingFont: 'fantasy' });
    const service = new PreferencesService();
    await service.load();
    expect(service.value().readingFont).toBe('system');
    expect(service.readingFontFamily()).toBe('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif');
  });
});
