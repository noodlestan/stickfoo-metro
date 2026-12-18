import { vi } from 'vitest';

type ToneTransportCallback = (scheduledTime: number) => void;

type ScheduledBeat = {
	callback: ToneTransportCallback;
	interval: string;
};

export const scheduledBeats: ScheduledBeat[] = [];

export const transportBpmMock = { value: 120 };

export const transportStartMock = vi.fn<() => void>();
export const transportStopMock = vi.fn<() => void>();
export const transportClearMock = vi.fn<(id: number) => void>();
export const transportScheduleRepeatMock = vi.fn<
	(callback: ToneTransportCallback, interval: string) => number
>((callback, interval) => {
	scheduledBeats.push({ callback, interval });
	return scheduledBeats.length;
});

/** @mocks Tone Transport from `tone` */
export function createToneTransportMock() {
	return {
		Transport: {
			bpm: transportBpmMock,
			start: transportStartMock,
			stop: transportStopMock,
			scheduleRepeat: transportScheduleRepeatMock,
			clear: transportClearMock,
		},
	};
}
