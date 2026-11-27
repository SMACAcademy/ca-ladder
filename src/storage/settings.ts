import type { FoundationDb } from './db';
import type { DeviceSettings } from './types';

export const DEFAULT_SETTINGS: DeviceSettings = {
  skin: 'quantmaster',
  theme: 'system',
  reducedMotion: 'system',
  celebrations: true,
  sound: false,
  challengeTimer: true,
  unlockAll: false,
  activeLearnerId: null,
  storageWarningSeen: false,
  installHintDismissed: false,
};

/** Key of the single settings row. */
export const DEVICE_KEY = 'device';

export interface SettingsRow {
  key: string;
  value: Partial<DeviceSettings>;
}

export function mergeSettings(stored: Partial<DeviceSettings> | undefined): DeviceSettings {
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function getSettings(db: FoundationDb): Promise<DeviceSettings> {
  const row = await db.settings.get(DEVICE_KEY);
  return mergeSettings(row?.value);
}

export async function setSettings(db: FoundationDb, patch: Partial<DeviceSettings>): Promise<DeviceSettings> {
  return db.transaction('rw', db.settings, async () => {
    const next = mergeSettings({ ...(await db.settings.get(DEVICE_KEY))?.value, ...patch });
    await db.settings.put({ key: DEVICE_KEY, value: next });
    return next;
  });
}
