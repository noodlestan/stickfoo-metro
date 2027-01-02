import { expect, it } from 'vitest';

import { DEFAULT_MODE, SUPPORTED_MODES, createModeService } from './index';
import type { PlaybackMode } from './index';

it('WHEN the service is created it defaults to metro mode', () => {
	const modeService = createModeService();

	expect(modeService.mode()).toBe('metro');
	expect(modeService.mode()).toBe(DEFAULT_MODE);
	expect(SUPPORTED_MODES).toEqual(['metro', 'pattern']);
});

it('WHEN the mode is set to pattern it switches', () => {
	const modeService = createModeService();

	modeService.setMode('pattern');

	expect(modeService.mode()).toBe('pattern');
});

it('WHEN an unsupported mode is set it is ignored', () => {
	const modeService = createModeService();

	modeService.setMode('pattern');
	modeService.setMode('song' as PlaybackMode);

	expect(modeService.mode()).toBe('pattern');
});
