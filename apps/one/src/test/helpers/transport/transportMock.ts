import type { Transport } from 'tone';
import { vi } from 'vitest';

import { scheduledRepeats } from './scheduledRepeats';
import { transportBpmMock } from './transportBpmMock';

export type TransportHandler = (...args: unknown[]) => void;

export const transportHandlers: Record<string, TransportHandler[]> = {};

/** @mocks Tone Transport from `tone` */
export const transportMock = {
	bpm: transportBpmMock,
	position: '100:0:0',
	loop: false,
	loopStart: '0:0:0',
	loopEnd: '0:0:0',
	timeSignature: 4,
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
