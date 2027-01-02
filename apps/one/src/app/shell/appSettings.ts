import type { VisualisationId } from './types';

export const APP_SETTINGS_STORAGE_KEY = 'metro-one:app-settings:v1';

export const DEFAULT_VISUALISATION: VisualisationId = 'flash';

export type AppSettings = {
	defaultVisualisation: VisualisationId;
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
	defaultVisualisation: DEFAULT_VISUALISATION,
};

type AppSettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

function isVisualisationId(value: unknown): value is VisualisationId {
	return value === 'flash' || value === 'leds';
}

export function loadAppSettings(storage: AppSettingsStorage = window.localStorage): AppSettings {
	try {
		const raw = storage.getItem(APP_SETTINGS_STORAGE_KEY);
		if (raw === null) {
			return DEFAULT_APP_SETTINGS;
		}
		const parsed: unknown = JSON.parse(raw);
		if (
			typeof parsed === 'object' &&
			parsed !== null &&
			'defaultVisualisation' in parsed &&
			isVisualisationId(parsed.defaultVisualisation)
		) {
			return { defaultVisualisation: parsed.defaultVisualisation };
		}
		return DEFAULT_APP_SETTINGS;
	} catch {
		return DEFAULT_APP_SETTINGS;
	}
}

export function saveAppSettings(
	settings: AppSettings,
	storage: AppSettingsStorage = window.localStorage,
): void {
	try {
		storage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
	} catch {
		// Storage unavailable (quota/private mode/security): the in-memory
		// selection still applies for this session; persistence is best-effort.
	}
}
