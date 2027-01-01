import type { FooInterval } from '../types';

export const FRAME_SIZE_EIGHTH = 0.5;
export const FRAME_SIZE_SIXTEENTH = 0.25;
export const FRAME_SIZE_MINIMUM = 0.125;

export const INTERVAL_FRAME_SIZES: Record<FooInterval, number> = {
	measure: NaN,
	beat: 1,
	eighth: FRAME_SIZE_EIGHTH,
	sixteenth: FRAME_SIZE_SIXTEENTH,
	frame: FRAME_SIZE_MINIMUM,
};
