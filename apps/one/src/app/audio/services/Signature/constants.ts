import type { FooSignature, SignatureTrackEvent } from '../../types';

export const DEFAULT_SIG_NUM = 4;
export const DEFAULT_SIG_DIV = 4;

export const DEFAULT_SIGNATURE: FooSignature = {
	num: DEFAULT_SIG_NUM,
	div: DEFAULT_SIG_DIV,
};

export const DEFAULT_SIGNATURE_EVENTS: SignatureTrackEvent[] = [
	{
		measure: 0,
		signature: DEFAULT_SIGNATURE,
		measures: 1,
		beats: 4,
	},
];

export const SUPPORTED_SIG_NUMS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const SUPPORTED_SIG_DIVS: readonly number[] = [2, 4, 8, 16];
