import type { Transport } from 'tone';
import { vi } from 'vitest';

import { scheduledRepeats } from './scheduledRepeats';
import { transportBpmMock } from './transportBpmMock';

export type TransportHandler = (...args: unknown[]) => void;

export const transportHandlers: Record<string, TransportHandler[]> = {};

/**
 * When set, `getTicksAtTime` returns this instead of deriving ticks from
 * `position`. The mock's `getTicksAtTime` ignores its argument, so tests must
 * set `transportTicksMock` or `position` explicitly to control its result.
 */
export const transportTicksMock = { value: undefined as number | undefined };

/** @mocks Tone Draw from `tone` (executes scheduled callbacks immediately) */
export const drawMock = {
	schedule: vi.fn<(callback: () => void, seconds?: number) => number>(callback => {
		callback();

		return 0;
	}),
};

export const getDrawMock = vi.fn(() => drawMock);

/** @mocks Tone Transport from `tone` */
export const transportMock = {
	bpm: transportBpmMock,
	position: '100:0:0',
	loop: false,
	loopStart: '0:0:0',
	loopEnd: '0:0:0',
	timeSignature: 4,
	PPQ: 192,
	getTicksAtTime: vi.fn(() => {
		// Ignores its argument: returns transportTicksMock or position-derived ticks.
		if (transportTicksMock.value !== undefined) {
			return transportTicksMock.value;
		}

		const parts = String(transportMock.position).split(':').map(Number);

		return ((parts[0] ?? 0) + (parts[2] ?? 0) / 4) * 192;
	}),
	start: vi.fn<() => void>(),
	pause: vi.fn<() => void>(),
	stop: vi.fn<() => void>(),
	on: vi.fn<(event: string, callback: TransportHandler) => void>((event, callback) => {
		const handlers = transportHandlers[event] ?? [];
		handlers.push(callback);
		transportHandlers[event] = handlers;
	}),
	off: vi.fn<(event: string, callback: TransportHandler) => void>((event, callback) => {
		const handlers = transportHandlers[event] ?? [];
		transportHandlers[event] = handlers.filter(handler => handler !== callback);
	}),
	scheduleRepeat: vi.fn<(callback: (scheduledTime: number) => void, interval: string) => number>(
		(callback, interval) => {
			scheduledRepeats.push({ callback, interval });
			return scheduledRepeats.length;
		},
	),
	clear: vi.fn<(id: number) => void>(),
} as unknown as typeof Transport;
