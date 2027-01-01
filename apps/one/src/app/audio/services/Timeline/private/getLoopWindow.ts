import type { TimelineTrack } from '../../../types';

export type LoopWindow = {
	startBeat: number;
	endBeat: number;
};

export const getLoopWindow = (timeline: TimelineTrack): LoopWindow => {
	const qualifyingMeasures = timeline.measures.filter(
		measure => measure.index >= 0 && !measure.end,
	);
	const firstMeasure = qualifyingMeasures[0];
	const lastMeasure = qualifyingMeasures[qualifyingMeasures.length - 1];

	if (!firstMeasure || !lastMeasure) {
		return {
			startBeat: 0,
			endBeat: 0,
		};
	}

	return {
		startBeat: firstMeasure.startBeat,
		endBeat: lastMeasure.startBeat + lastMeasure.beats,
	};
};
