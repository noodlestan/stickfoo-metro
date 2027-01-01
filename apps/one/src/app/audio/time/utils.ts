import { TimelineError } from '../services/Timeline/TimeLineError';
import { findFirstMeasure } from '../services/Timeline/findFirstMeasure';
import { findMeasure } from '../services/Timeline/findMeasure';
import { findMeasureByToneBeat } from '../services/Timeline/findMeasureByToneBeat';
import type { FooInterval, FooMeasure, FooTime, TimelineTrack } from '../types';

import { FRAME_SIZE_MINIMUM, INTERVAL_FRAME_SIZES } from './constants';

type NextDivisionFn = (timeline: TimelineTrack, time: FooTime, interval?: FooInterval) => FooTime;

type AddFn = (timeline: TimelineTrack, time: FooTime, interval: FooInterval) => FooTime;

const TOLERANCE = 1 / 1000;

const isZero = (frame: number): boolean => Math.abs(frame) < TOLERANCE;

const roundFrame = (frame: number): number =>
	Math.round(frame / FRAME_SIZE_MINIMUM) * FRAME_SIZE_MINIMUM;

export const nextMeasure: NextDivisionFn = (timeline: TimelineTrack, time: FooTime) => {
	if (time.frame === 0 && time.beat === 0) {
		return { ...time };
	} else {
		return {
			measure: time.measure + 1,
			beat: 0,
			frame: 0,
		};
	}
};

export const nextBeat: NextDivisionFn = (timeline: TimelineTrack, time: FooTime) => {
	if (isZero(time.frame)) {
		return { ...time };
	}

	const beat = time.beat + 1;
	const measure = findMeasure(timeline, time.measure) as FooMeasure;

	if (beat === measure.signature.num) {
		return {
			measure: time.measure + 1,
			beat: 0,
			frame: 0,
		};
	} else {
		return {
			measure: time.measure,
			beat,
			frame: 0,
		};
	}
};

export const nextFrame: NextDivisionFn = (
	timeline: TimelineTrack,
	time: FooTime,
	interval?: FooInterval,
) => {
	const frameSize = INTERVAL_FRAME_SIZES[interval || 'beat'];
	const frame = roundFrame(time.frame + frameSize - (time.frame % frameSize));

	if (frame < 1) {
		return {
			measure: time.measure,
			beat: time.beat,
			frame,
		};
	}

	const beat = time.beat + 1;
	const measure = findMeasure(timeline, time.measure) as FooMeasure;

	if (beat === measure.signature.num) {
		return {
			measure: time.measure + 1,
			beat: 0,
			frame: frame - 1,
		};
	} else {
		return {
			measure: time.measure,
			beat,
			frame: frame - 1,
		};
	}
};

const nextDivisionMap: Record<FooInterval, NextDivisionFn> = {
	measure: nextMeasure,
	beat: nextBeat,
	eighth: nextFrame,
	sixteenth: nextFrame,
	frame: nextFrame,
};

export function nextDivision(
	timeline: TimelineTrack,
	time: FooTime,
	interval: FooInterval,
): FooTime {
	const nextDivisionFn = nextDivisionMap[interval];

	return nextDivisionFn(timeline, time, interval);
}

export function addBeats(
	timeline: TimelineTrack,
	time: FooTime,
	beats: number,
	underflow?: boolean,
): FooTime {
	if (!beats) {
		return { ...time };
	}

	const measure = findMeasure(timeline, time.measure);

	if (!measure) {
		throw new TimelineError(time);
	}

	// `startBeat` is in quarter units; beat/frame are in signature beat units.
	// Scale by 4 / div so advancing one beat at div 8 moves half a quarter.
	const beatScale = 4 / measure.signature.div;
	const currentQuarters = measure.startBeat + (time.beat + time.frame) * beatScale;
	const targetQuarters = currentQuarters + beats * beatScale;
	const { measures } = timeline;
	const targetMeasure = findMeasureByToneBeat(timeline, targetQuarters);

	if (!targetMeasure) {
		if (beats > 0) {
			const lastMeasure = measures.slice(-1)[0] as FooMeasure;

			return {
				measure: lastMeasure.index,
				beat: lastMeasure.signature.num - 1,
				frame: 0.99999999,
			};
		} else if (beats < 0) {
			const firstMeasure = underflow ? (measures[0] as FooMeasure) : findFirstMeasure(timeline);

			return {
				measure: firstMeasure.index,
				beat: 0,
				frame: 0,
			};
		}
	} else if (targetMeasure.index < 0 && beats < 0 && !underflow) {
		return {
			measure: 0,
			beat: 0,
			frame: 0,
		};
	}

	const resolvedTargetMeasure = targetMeasure as FooMeasure;
	const targetOffset =
		(targetQuarters - resolvedTargetMeasure.startBeat) * (resolvedTargetMeasure.signature.div / 4);
	const beat = Math.floor(targetOffset);
	const frame = targetOffset - beat;

	return {
		measure: resolvedTargetMeasure.index,
		beat,
		frame,
	};
}

const addMeasure: AddFn = (_timeline: TimelineTrack, time: FooTime) => {
	return {
		measure: time.measure + 1,
		beat: time.beat,
		frame: time.frame,
	};
};

const addFrame: AddFn = (timeline: TimelineTrack, time: FooTime, interval: FooInterval) => {
	const frameSize = INTERVAL_FRAME_SIZES[interval];

	return addBeats(timeline, time, frameSize);
};

const addMap: Record<FooInterval, AddFn> = {
	measure: addMeasure,
	beat: addFrame,
	eighth: addFrame,
	sixteenth: addFrame,
	frame: addFrame,
};

export function addInterval(
	timeline: TimelineTrack,
	time: FooTime,
	interval: FooInterval,
): FooTime {
	const addFn = addMap[interval];

	return addFn(timeline, time, interval);
}

export function toToneTime(timeline: TimelineTrack, time: FooTime): string {
	const measure = findMeasure(timeline, time.measure);

	if (!measure) {
		throw new TimelineError(time);
	}

	const quarters = measure.startBeat + (time.beat + time.frame) * (4 / measure.signature.div);

	return `${Math.floor(quarters)}:0:${(quarters % 1) * 4}`;
}

export function fooTimeFromQuarters(quarters: number, timeline: TimelineTrack): FooTime {
	const { measures } = timeline;
	const measure = findMeasureByToneBeat(timeline, quarters);

	if (!measure || (measure.end && quarters - measure.startBeat)) {
		const lastMeasure = measures[measures.length - 1] as FooMeasure;

		return {
			measure: lastMeasure.index,
			beat: 1,
			frame: 0,
		};
	}

	const offset = (quarters - measure.startBeat) * (measure.signature.div / 4);
	const beat = Math.floor(offset);
	const frame = offset - beat;

	return {
		measure: measure.index,
		beat,
		frame,
	};
}

export function fooTimeFromTicks(ticks: number, timeline: TimelineTrack, ppq: number): FooTime {
	return fooTimeFromQuarters(ticks / ppq, timeline);
}

export function fromToneTime(transport: { position: unknown }, timeline: TimelineTrack): FooTime {
	const positionComponents = String(transport.position).split(':').map(Number);
	const toneBeat = positionComponents[0] as number;
	const toneSixteenths = positionComponents[2] as number;

	return fooTimeFromQuarters(toneBeat + toneSixteenths / 4, timeline);
}
