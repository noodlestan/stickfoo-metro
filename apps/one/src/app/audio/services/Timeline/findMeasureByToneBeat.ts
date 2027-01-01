import type { FooMeasure, TimelineTrack } from '../../types';

export function findMeasureByToneBeat(
	timeline: TimelineTrack,
	targetBeat: number,
): FooMeasure | undefined {
	const { measures } = timeline;

	return measures.find(
		measure => measure.startBeat <= targetBeat && measure.startBeat + measure.beats > targetBeat,
	);
}
