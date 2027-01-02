import { createSignal } from 'solid-js';

import { DEFAULT_MODE, SUPPORTED_MODES } from './constants';
import type { ModeService, PlaybackMode } from './types';

export function createModeService(): ModeService {
	const [mode, setModeState] = createSignal<PlaybackMode>(DEFAULT_MODE);

	function setMode(value: PlaybackMode): void {
		if (SUPPORTED_MODES.includes(value)) {
			setModeState(value);
		}
	}

	return {
		mode,
		setMode,
	};
}
