import type { Transport } from 'tone';
import { vi } from 'vitest';

import { scheduledBeats } from './scheduledBeats';
import { transportBpmMock } from './transportBpmMock';

/** @mocks Tone Transport from `tone` */
export const transportMock = {
	bpm: transportBpmMock,
	start: vi.fn<() => void>(),
	stop: vi.fn<() => void>(),
	scheduleRepeat: vi.fn<(callback: (scheduledTime: number) => void, interval: string) => number>(
		(callback, interval) => {
			scheduledBeats.push({ callback, interval });
			return scheduledBeats.length;
		},
	),
	clear: vi.fn<(id: number) => void>(),
} as unknown as typeof Transport;
