import type { FooMeasure, TimelineTrack } from '../../types';

export function findMeasure(timeline: TimelineTrack, index: number): FooMeasure | undefined {
	const { measures, offset } = timeline;

	return measures[index + offset];
}
