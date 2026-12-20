import type { Transport } from 'tone';
import { vi } from 'vitest';

type ToneTransportCallback = (scheduledTime: number) => void;

type ScheduledBeat = {
	callback: ToneTransportCallback;
	interval: string;
};

export const scheduledBeats: ScheduledBeat[] = [];

export const transportBpmMock = { value: 120 };

type ToneTransportMock = {
	bpm: { value: number };
	start: () => void;
	stop: () => void;
	scheduleRepeat: (callback: ToneTransportCallback, interval: string) => number;
	clear: (id: number) => void;
};

/** @mocks Tone Transport from `tone` */
export function createToneTransportMock(
	overrides: Partial<ToneTransportMock> = {},
): typeof Transport {
	return {
		bpm: overrides.bpm ?? transportBpmMock,
		start: overrides.start ?? vi.fn<() => void>(),
		stop: overrides.stop ?? vi.fn<() => void>(),
		scheduleRepeat:
			overrides.scheduleRepeat ??
			vi.fn<(callback: ToneTransportCallback, interval: string) => number>((callback, interval) => {
				scheduledBeats.push({ callback, interval });
				return scheduledBeats.length;
			}),
		clear: overrides.clear ?? vi.fn<(id: number) => void>(),
	} as unknown as typeof Transport;
}
