import { expect, it } from 'vitest';

import { TimelineError } from '../services/Timeline/TimeLineError';
import type { FooMeasure, TimelineTrack } from '../types';

import {
	addBeats,
	addInterval,
	fromToneTime,
	nextBeat,
	nextDivision,
	nextFrame,
	toToneTime,
} from './utils';

function makeMeasureFixture(overrides: Partial<FooMeasure> = {}): FooMeasure {
	return {
		index: 0,
		part: 'metro',
		signature: { num: 4, div: 4 },
		beats: 4,
		startBeat: 0,
		partIndex: 0,
		arrangementIndex: 0,
		repeat: 1,
		...overrides,
	};
}

function makeFourFourTimelineFixture(): TimelineTrack {
	return {
		offset: 0,
		measures: [
			makeMeasureFixture({ index: 0, startBeat: 0 }),
			makeMeasureFixture({ index: 1, startBeat: 4 }),
		],
	};
}

function makeFourEightTimelineFixture(): TimelineTrack {
	return {
		offset: 0,
		measures: [
			makeMeasureFixture({
				index: 0,
				signature: { num: 4, div: 8 },
				beats: 2,
				startBeat: 0,
			}),
			makeMeasureFixture({
				index: 1,
				signature: { num: 4, div: 8 },
				beats: 2,
				startBeat: 2,
			}),
		],
	};
}

function makeOddSignatureTimelineFixture(): TimelineTrack {
	return {
		offset: 0,
		measures: [
			makeMeasureFixture({
				index: 0,
				signature: { num: 3, div: 8 },
				beats: 1.5,
				startBeat: 0,
			}),
			makeMeasureFixture({
				index: 1,
				signature: { num: 5, div: 8 },
				beats: 2.5,
				startBeat: 1.5,
			}),
			makeMeasureFixture({
				index: 2,
				signature: { num: 12, div: 8 },
				beats: 6,
				startBeat: 4,
			}),
			makeMeasureFixture({ index: 3, startBeat: 10 }),
		],
	};
}

function makeSingleMeasureTimelineFixture(div: number, beats: number): TimelineTrack {
	return {
		offset: 0,
		measures: [
			makeMeasureFixture({
				index: 0,
				signature: { num: 4, div },
				beats,
				startBeat: 100,
			}),
		],
	};
}

it('WHEN div is 2 a frame fraction round-trips through Tone time', () => {
	const timeline = makeSingleMeasureTimelineFixture(2, 8);

	const toneTime = toToneTime(timeline, { measure: 0, beat: 0, frame: 0.5 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('101:0:0');
	expect(result.measure).toBe(0);
	expect(result.beat).toBe(0);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN div is 4 a frame fraction round-trips through Tone time', () => {
	const timeline = makeSingleMeasureTimelineFixture(4, 4);

	const toneTime = toToneTime(timeline, { measure: 0, beat: 0, frame: 0.5 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('100:0:2');
	expect(result.measure).toBe(0);
	expect(result.beat).toBe(0);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN div is 8 a frame fraction round-trips through Tone time', () => {
	const timeline = makeSingleMeasureTimelineFixture(8, 2);

	const toneTime = toToneTime(timeline, { measure: 0, beat: 0, frame: 0.5 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('100:0:1');
	expect(result.measure).toBe(0);
	expect(result.beat).toBe(0);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN div is 16 a fractional sixteenth round-trips through Tone time', () => {
	const timeline = makeSingleMeasureTimelineFixture(16, 1);

	const toneTime = toToneTime(timeline, { measure: 0, beat: 0, frame: 0.5 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('100:0:0.5');
	expect(result.measure).toBe(0);
	expect(result.beat).toBe(0);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN a beat and frame fraction are given in 4/4 they round-trip through Tone time', () => {
	const timeline = makeSingleMeasureTimelineFixture(4, 4);

	const toneTime = toToneTime(timeline, { measure: 0, beat: 1, frame: 0.25 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('101:0:1');
	expect(result.measure).toBe(0);
	expect(result.beat).toBe(1);
	expect(result.frame).toBeCloseTo(0.25);
});

it('WHEN an odd signature measure is given it round-trips with div scaling in both directions', () => {
	const timeline = makeOddSignatureTimelineFixture();

	const toneTime = toToneTime(timeline, { measure: 1, beat: 2, frame: 0.5 });
	const result = fromToneTime({ position: toneTime }, timeline);

	expect(toneTime).toBe('2:0:3');
	expect(result.measure).toBe(1);
	expect(result.beat).toBe(2);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN the frame is non-zero nextBeat advances to the following beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextBeat(timeline, { measure: 0, beat: 0, frame: 0.5 });

	expect(result).toEqual({ measure: 0, beat: 1, frame: 0 });
});

it('WHEN the frame is zero nextBeat returns the same time', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextBeat(timeline, { measure: 0, beat: 2, frame: 0 });

	expect(result).toEqual({ measure: 0, beat: 2, frame: 0 });
});

it('WHEN nextBeat crosses the last beat it advances to the following measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextBeat(timeline, { measure: 0, beat: 3, frame: 0.5 });

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN nextBeat is at div 8 it advances within the measure by signature beats, not quarters', () => {
	const timeline = makeFourEightTimelineFixture();

	const result = nextBeat(timeline, { measure: 0, beat: 1, frame: 0.5 });

	expect(result).toEqual({ measure: 0, beat: 2, frame: 0 });
});

it('WHEN nextFrame uses the frame interval it rounds to the nearest 0.125 frame', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextFrame(timeline, { measure: 0, beat: 0, frame: 0 }, 'frame');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.125 });
});

it('WHEN nextFrame uses the eighth interval it advances half a beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextFrame(timeline, { measure: 0, beat: 0, frame: 0 }, 'eighth');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.5 });
});

it('WHEN nextFrame uses the sixteenth interval it advances a quarter of a beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextFrame(timeline, { measure: 0, beat: 0, frame: 0 }, 'sixteenth');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.25 });
});

it('WHEN nextFrame crosses the last beat it advances to the following measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextFrame(timeline, { measure: 0, beat: 3, frame: 0.5 }, 'eighth');

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN nextFrame crosses the last eighth beat at div 8 it advances to the following measure', () => {
	const timeline = makeFourEightTimelineFixture();

	const result = nextFrame(timeline, { measure: 0, beat: 3, frame: 0.5 }, 'eighth');

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN nextDivision uses the measure interval it advances to the following measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = nextDivision(timeline, { measure: 0, beat: 1, frame: 0 }, 'measure');

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN addBeats crosses a measure boundary it lands in the following measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addBeats(timeline, { measure: 0, beat: 3, frame: 0 }, 1);

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN addBeats adds a fractional amount it lands on the fractional beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addBeats(timeline, { measure: 0, beat: 0, frame: 0 }, 4.5);

	expect(result.measure).toBe(1);
	expect(result.beat).toBe(0);
	expect(result.frame).toBeCloseTo(0.5);
});

it('WHEN addBeats subtracts across a measure boundary it lands in the previous measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addBeats(timeline, { measure: 1, beat: 0, frame: 0 }, -1);

	expect(result).toEqual({ measure: 0, beat: 3, frame: 0 });
});

it('WHEN addBeats adds one and a half eighth beats it lands mid-measure in beat units', () => {
	const timeline = makeOddSignatureTimelineFixture();

	const result = addBeats(timeline, { measure: 0, beat: 0, frame: 0 }, 1.5);

	expect(result).toEqual({ measure: 0, beat: 1, frame: 0.5 });
});

it('WHEN addBeats adds three eighth beats it lands at the next measure start', () => {
	const timeline = makeOddSignatureTimelineFixture();

	const result = addBeats(timeline, { measure: 0, beat: 0, frame: 0 }, 3);

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN addInterval uses beat at div 8 it advances one eighth beat (half a quarter)', () => {
	const timeline = makeSingleMeasureTimelineFixture(8, 2);

	const result = addInterval(timeline, { measure: 0, beat: 0, frame: 0 }, 'beat');

	expect(result).toEqual({ measure: 0, beat: 1, frame: 0 });
});

it('WHEN addBeats goes before the first measure it returns the first measure at beat 0', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addBeats(timeline, { measure: 0, beat: 0, frame: 0 }, -1);

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0 });
});

it('WHEN addBeats goes past the last measure it returns the last measure near its end', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addBeats(timeline, { measure: 1, beat: 3, frame: 0 }, 1);

	expect(result.measure).toBe(1);
	expect(result.beat).toBe(3);
	expect(result.frame).toBeCloseTo(0.99999999);
});

it('WHEN addBeats goes past the last measure at div 8 it clamps to beat num - 1', () => {
	const timeline = makeFourEightTimelineFixture();

	const result = addBeats(timeline, { measure: 1, beat: 3, frame: 0 }, 1);

	expect(result.measure).toBe(1);
	expect(result.beat).toBe(3);
	expect(result.frame).toBeCloseTo(0.99999999);
});

it('WHEN addInterval uses eighth it advances half a beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 0, frame: 0 }, 'eighth');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.5 });
});

it('WHEN addInterval uses beat it advances one beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 0, frame: 0 }, 'beat');

	expect(result).toEqual({ measure: 0, beat: 1, frame: 0 });
});

it('WHEN addInterval uses sixteenth it advances a quarter of a beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 0, frame: 0 }, 'sixteenth');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.25 });
});

it('WHEN addInterval uses frame it advances an eighth of a beat', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 0, frame: 0 }, 'frame');

	expect(result).toEqual({ measure: 0, beat: 0, frame: 0.125 });
});

it('WHEN addInterval uses eighth across a measure boundary it advances to the following measure', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 3, frame: 0.5 }, 'eighth');

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});

it('WHEN addInterval uses measure it preserves the beat and frame', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = addInterval(timeline, { measure: 0, beat: 2, frame: 0.5 }, 'measure');

	expect(result).toEqual({ measure: 1, beat: 2, frame: 0.5 });
});

it('WHEN toToneTime is given a missing measure it throws a TimelineError', () => {
	const timeline = makeFourFourTimelineFixture();

	const invokeToToneTime = () => toToneTime(timeline, { measure: 99, beat: 0, frame: 0 });

	expect(invokeToToneTime).toThrow(TimelineError);
	expect(invokeToToneTime).toThrow('Invalid time: 99:0:0');
});

it('WHEN fromToneTime is given a position beyond the timeline it returns the last measure at beat 1', () => {
	const timeline = makeFourFourTimelineFixture();

	const result = fromToneTime({ position: '999:0:0' }, timeline);

	expect(result).toEqual({ measure: 1, beat: 1, frame: 0 });
});

it('WHEN fromToneTime is given a position inside the end measure past its start it returns the last measure at beat 1', () => {
	const timeline: TimelineTrack = {
		offset: 0,
		measures: [
			makeMeasureFixture({ index: 0, startBeat: 0 }),
			makeMeasureFixture({ index: 1, startBeat: 4, end: true, part: '' }),
		],
	};

	const result = fromToneTime({ position: '5:0:2' }, timeline);

	expect(result).toEqual({ measure: 1, beat: 1, frame: 0 });
});

it('WHEN fromToneTime is given the exact start of the end measure it returns that measure at beat 0', () => {
	const timeline: TimelineTrack = {
		offset: 0,
		measures: [
			makeMeasureFixture({ index: 0, startBeat: 0 }),
			makeMeasureFixture({ index: 1, startBeat: 4, end: true, part: '' }),
		],
	};

	const result = fromToneTime({ position: '4:0:0' }, timeline);

	expect(result).toEqual({ measure: 1, beat: 0, frame: 0 });
});
