import type { FooMeasure, TimelineTrack } from '../../../app/audio/types';

export function makeMeasureFixture(overrides: Partial<FooMeasure> = {}): FooMeasure {
	return {
		index: 0,
		part: 'metro',
		signature: { num: 4, div: 4 },
		beats: 4,
		startBeat: 100,
		partIndex: 0,
		arrangementIndex: 0,
		repeat: 1,
		...overrides,
	};
}

export function makeTimelineFixture(measures: FooMeasure[]): TimelineTrack {
	return { measures, offset: 0 };
}

export function makeDefaultTimelineFixture(): TimelineTrack {
	return makeTimelineFixture([
		makeMeasureFixture(),
		makeMeasureFixture({ index: 1, startBeat: 104, end: true }),
	]);
}
