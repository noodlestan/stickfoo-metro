import { createSignal } from 'solid-js';

import { DEFAULT_BPM, MAX_BPM, MIN_BPM } from './constants';
import { type TempoService } from './types';

export function createTempoService(): TempoService {
	const [bpm, setBpmState] = createSignal(DEFAULT_BPM);

	function setBpm(value: number): void {
		const clampedBpm = Math.min(Math.max(value, MIN_BPM), MAX_BPM);
		const roundedBpm = Math.round(100 * clampedBpm) / 100;

		setBpmState(roundedBpm);
	}

	return {
		bpm,
		setBpm,
	};
}
