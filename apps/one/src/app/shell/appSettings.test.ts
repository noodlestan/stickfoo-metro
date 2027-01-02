import { describe, expect, it, vi } from 'vitest';

import {
	APP_SETTINGS_STORAGE_KEY,
	DEFAULT_APP_SETTINGS,
	loadAppSettings,
	saveAppSettings,
} from './appSettings';

function storageDouble(initial: Record<string, string> = {}) {
	const store = new Map(Object.entries(initial));
	return {
		getItem: vi.fn((key: string): string | null => store.get(key) ?? null),
		setItem: vi.fn((key: string, value: string): void => {
			store.set(key, value);
		}),
		store,
	};
}

describe('loadAppSettings', () => {
	it('WHEN no value is stored THEN it returns the Flash default', () => {
		expect(loadAppSettings(storageDouble())).toEqual(DEFAULT_APP_SETTINGS);
	});

	it('WHEN a valid LEDs setting is stored THEN it returns LEDs', () => {
		const storage = storageDouble({
			[APP_SETTINGS_STORAGE_KEY]: JSON.stringify({ defaultVisualisation: 'leds' }),
		});

		expect(loadAppSettings(storage)).toEqual({ defaultVisualisation: 'leds' });
	});

	it('WHEN the stored value is malformed JSON THEN it returns the Flash default', () => {
		const storage = storageDouble({ [APP_SETTINGS_STORAGE_KEY]: '{not-json' });

		expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
	});

	it('WHEN the stored visualisation is not a known id THEN it returns the Flash default', () => {
		const storage = storageDouble({
			[APP_SETTINGS_STORAGE_KEY]: JSON.stringify({ defaultVisualisation: 'classic' }),
		});

		expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
	});

	it('WHEN reading storage throws THEN it returns the Flash default', () => {
		const storage = {
			getItem: vi.fn((): string | null => {
				throw new Error('denied');
			}),
			setItem: vi.fn(),
		};

		expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
	});
});

describe('saveAppSettings', () => {
	it('WHEN saving THEN it writes the pinned key and JSON shape', () => {
		const storage = storageDouble();

		saveAppSettings({ defaultVisualisation: 'leds' }, storage);

		expect(storage.setItem).toHaveBeenCalledWith(
			APP_SETTINGS_STORAGE_KEY,
			'{"defaultVisualisation":"leds"}',
		);
		expect(storage.store.get(APP_SETTINGS_STORAGE_KEY)).toBe('{"defaultVisualisation":"leds"}');
	});

	it('WHEN writing storage throws THEN it swallows the error', () => {
		const storage = {
			getItem: vi.fn((): string | null => null),
			setItem: vi.fn((): void => {
				throw new Error('quota');
			}),
		};

		expect(() => saveAppSettings({ defaultVisualisation: 'flash' }, storage)).not.toThrow();
	});
});
