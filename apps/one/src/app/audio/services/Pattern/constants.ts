import type { SamplesMap } from '../Sampler';

import type { PatternLane } from './types';

export const PATTERN_LANES: readonly PatternLane[] = [
	{ id: 'click', label: 'Click', note: 'C1', sample: '/audio/metronome/click.wav' },
	{ id: 'wood', label: 'Wood', note: 'C2', sample: '/audio/metronome/wood.mp3' },
];

export const PATTERN_STEPS_PER_BEAT = 4;
export const PATTERN_MAX_BEATS = 12;
export const PATTERN_MAX_STEPS = PATTERN_STEPS_PER_BEAT * PATTERN_MAX_BEATS;
export const PATTERN_VELOCITY = 1;

export const PATTERN_SAMPLE_MAP: SamplesMap = {
	C1: '/audio/metronome/click.wav',
	C2: '/audio/metronome/wood.mp3',
};
