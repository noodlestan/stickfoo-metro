import { beforeEach, expect, it, vi } from 'vitest';

import { scheduledBeats } from '../../../../test/helpers/transport/scheduledBeats';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import { transportMock } from '../../../../test/helpers/transport/transportMock';

import { createTransportService } from './index';

const transportClearMock = vi.mocked(transportMock.clear);
const transportScheduleRepeatMock = vi.mocked(transportMock.scheduleRepeat);
const transportStartMock = vi.mocked(transportMock.start);
const transportStopMock = vi.mocked(transportMock.stop);

vi.mock('tone', async () => {
	const { transportMock } = await import('../../../../test/helpers/transport/transportMock');

	return { getTransport: () => transportMock };
});

beforeEach(() => {
	vi.clearAllMocks();
	scheduledBeats.length = 0;
	transportBpmMock.value = 120;
});

it('WHEN the service is created it does not start or schedule the transport', () => {
	createTransportService();

	expect(transportStartMock).not.toHaveBeenCalled();
	expect(transportStopMock).not.toHaveBeenCalled();
	expect(transportScheduleRepeatMock).not.toHaveBeenCalled();
});

it('WHEN the service starts and stops it calls the transport lifecycle methods', () => {
	const transportService = createTransportService();

	transportService.start();
	transportService.stop();

	expect(transportStartMock).toHaveBeenCalledOnce();
	expect(transportStopMock).toHaveBeenCalledOnce();
});

it('WHEN the BPM is set it writes the value to Tone Transport', () => {
	const transportService = createTransportService();

	transportService.setBpm(100);

	expect(transportBpmMock.value).toBe(100);
});

it('WHEN a beat is scheduled it registers a quarter-note repeat and returns its event id', () => {
	const transportService = createTransportService();
	const callback = () => {};

	const eventId = transportService.scheduleBeat(callback);

	expect(transportScheduleRepeatMock).toHaveBeenCalledOnce();
	expect(transportScheduleRepeatMock).toHaveBeenCalledWith(callback, '4n');
	expect(eventId).toBe(1);
});

it('WHEN the scheduled callback runs it receives Tone Transport scheduled time', () => {
	const transportService = createTransportService();
	const scheduledTimes: number[] = [];

	transportService.scheduleBeat(scheduledTime => {
		scheduledTimes.push(scheduledTime);
	});

	const scheduledBeat = scheduledBeats[0];
	if (scheduledBeat === undefined) {
		throw new Error('Expected the Tone Transport mock to capture the scheduled beat.');
	}

	scheduledBeat.callback(1.25);

	expect(scheduledTimes).toEqual([1.25]);
});

it('WHEN a beat is unscheduled it clears the matching transport event id', () => {
	const transportService = createTransportService();
	const eventId = transportService.scheduleBeat(() => {});

	transportService.unscheduleBeat(eventId);

	expect(transportClearMock).toHaveBeenCalledOnce();
	expect(transportClearMock).toHaveBeenCalledWith(eventId);
});
