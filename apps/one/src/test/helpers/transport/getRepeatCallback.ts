import { scheduledRepeats } from './scheduledRepeats';
import { type TransportHandler, transportHandlers, transportMock } from './transportMock';

export type RepeatSelection = 'first' | 'last';

export function getRepeatCallback(
	interval: string,
	selection: RepeatSelection = 'first',
): (scheduledTime: number) => void {
	const repeat =
		selection === 'last'
			? scheduledRepeats.filter(candidate => candidate.interval === interval).at(-1)
			: scheduledRepeats.find(candidate => candidate.interval === interval);

	if (repeat === undefined) {
		throw new Error(`Expected a scheduled repeat for interval "${interval}".`);
	}

	return repeat.callback;
}

export function getLoopStartHandler(): TransportHandler {
	const handlers = transportHandlers.loopStart ?? [];
	const handler = handlers[0];

	if (handler === undefined) {
		throw new Error('Expected a loopStart handler to be registered.');
	}

	return handler;
}

export function tickAt(
	position: string,
	scheduledTime: number,
	selection: RepeatSelection = 'first',
): void {
	transportMock.position = position;
	getRepeatCallback('4n', selection)(scheduledTime);
}

export function refreshAt(position: string, selection: RepeatSelection = 'first'): void {
	transportMock.position = position;
	getRepeatCallback('32n', selection)(0);
}
