import { createEffect, createSignal, onCleanup, untrack } from 'solid-js';
import { getTransport } from 'tone';

import {
	addInterval,
	fooTimeFromTicks,
	fromToneTime,
	nextDivision,
	toToneTime,
} from '../../time/utils';
import type { FooInterval, FooMeasure, FooTime, TimelineTrack, TransportLoop } from '../../types';
import { findFirstMeasure, findMeasure, getLoopWindow } from '../Timeline';

import { TRANSPORT_MAX_TONE_TIME, TRANSPORT_START } from './constants';
import { shouldTrigger } from './private/shouldTrigger';
import type {
	TransportFunction,
	TransportSchedule,
	TransportService,
	TransportServiceDependencies,
} from './types';

export function createTransportService(
	dependencies: TransportServiceDependencies,
): TransportService {
	const { timelineService, signatureService, tempoService } = dependencies;
	const transport = getTransport();

	// Position/loop strings below are in cumulative quarters, so the
	// time signature must be 1 before any of them is parsed or set.
	transport.timeSignature = 1;

	const [isPlaying, setIsPlaying] = createSignal(false);
	const [time, setTime] = createSignal<FooTime>({ measure: 0, beat: 0, frame: 0 });
	const [loop, setLoop] = createSignal<TransportLoop>({
		on: false,
		start: { measure: 0, beat: 0, frame: 0 },
		end: { measure: 1, beat: 0, frame: 0 },
	});
	const [loopCount, setLoopCount] = createSignal(0);

	const schedules: TransportSchedule[] = [];
	let counter = 0;
	const skipListeners = new Set<(time: FooTime) => void>();

	let soundingTimeline: TimelineTrack = timelineService.createTimelineTrack();
	let lastSyncedMeasureIndex: number | undefined;

	function syncSignature(measure: FooMeasure): void {
		if (measure.index === lastSyncedMeasureIndex) {
			return;
		}

		lastSyncedMeasureIndex = measure.index;
		signatureService.setSignature(measure.signature);
	}

	function setLoopOn(on: boolean): void {
		setLoop(previousLoop => ({ ...previousLoop, on }));
	}

	function applyLoopWindow(timeline: TimelineTrack): void {
		if (loop().on) {
			const loopWindow = getLoopWindow(timeline);

			transport.loop = true;
			transport.loopStart = `${loopWindow.startBeat}:0:0`;
			transport.loopEnd = `${loopWindow.endBeat}:0:0`;
		} else {
			transport.loopEnd = TRANSPORT_MAX_TONE_TIME;
		}
	}

	function resetSchedules(newTime: FooTime): void {
		for (const schedule of schedules) {
			schedule.next = nextDivision(soundingTimeline, newTime, schedule.interval);
		}
	}

	function jumpToTime(target: FooTime): void {
		soundingTimeline = timelineService.createTimelineTrack();
		const measure = findMeasure(soundingTimeline, target.measure);

		if (!measure) {
			return;
		}

		transport.position = toToneTime(soundingTimeline, target);
		setTime(target);
		signatureService.setSignature(measure.signature);
		lastSyncedMeasureIndex = measure.index;
		resetSchedules(target);
	}

	function rewind(): void {
		jumpToTime(TRANSPORT_START);
	}

	function goTo(target: FooTime, interrupt?: boolean): void {
		if (!isPlaying() || interrupt) {
			jumpToTime(target);
		}
	}

	function start(): void {
		if (!isPlaying()) {
			soundingTimeline = timelineService.createTimelineTrack();
			const currentTime = fromToneTime(transport, soundingTimeline);
			const measure = findMeasure(soundingTimeline, currentTime.measure);

			if (measure) {
				// Refreshing the timeline is a sync boundary, so re-push the
				// current measure's signature even when its index is unchanged.
				lastSyncedMeasureIndex = undefined;
				syncSignature(measure);
				setTime(currentTime);
			}

			applyLoopWindow(soundingTimeline);
		}

		transport.start();
		setIsPlaying(true);
	}

	function stop(): void {
		transport.pause();
		jumpToTime(TRANSPORT_START);
		setIsPlaying(false);
	}

	function schedule(fn: TransportFunction, interval: FooInterval): number {
		const id = counter;
		counter += 1;
		const currentTime = fromToneTime(transport, soundingTimeline);
		const next = nextDivision(soundingTimeline, currentTime, interval);

		schedules.push({ id, fn, interval, next });

		return id;
	}

	function unschedule(id: number): void {
		const index = schedules.findIndex(schedule => schedule.id === id);

		if (index > -1) {
			schedules.splice(index, 1);
		}
	}

	function onSkip(fn: (time: FooTime) => void): VoidFunction {
		skipListeners.add(fn);

		return () => {
			skipListeners.delete(fn);
		};
	}

	function processTimeline(seconds?: number) {
		const timeline = soundingTimeline;

		// Inside scheduled callbacks, derive time from the callback's scheduled
		// seconds (ticks at that time, loop-aware) instead of reading position
		// at invocation time, which lags by the lookahead and pre-dates a wrap.
		const currentTime =
			seconds !== undefined
				? fooTimeFromTicks(transport.getTicksAtTime(seconds), timeline, transport.PPQ)
				: fromToneTime(transport, timeline);
		const measure = findMeasure(timeline, currentTime.measure);

		if (measure) {
			setTime(currentTime);
			syncSignature(measure);
		}

		return {
			timeline,
			time: currentTime,
			measure,
		};
	}

	function tick(currentTime: number): void {
		const { timeline, time: tickTime, measure } = processTimeline(currentTime);

		if (!measure || (measure.end && tickTime.beat > 0)) {
			transport.pause();
			setIsPlaying(false);

			return;
		}

		for (const schedule of schedules) {
			if (shouldTrigger(schedule, tickTime)) {
				schedule.fn(currentTime, tickTime);
				schedule.next = addInterval(timeline, schedule.next, schedule.interval);
			}
		}
	}

	function handleLoopStart(contextSeconds?: number, _transportSeconds?: number): void {
		if (_transportSeconds !== undefined) {
			// Intentionally unused: elapsed transport seconds are not context time.
		}

		soundingTimeline = timelineService.createTimelineTrack();
		const firstMeasure = findFirstMeasure(soundingTimeline);

		// Tone emits loopStart(tickTime, elapsedTransportSeconds) after
		// setTicksAtTime(loopStart, tickTime): the first argument is context
		// seconds (the scheduled boundary time) and the second is elapsed
		// transport seconds. getTicksAtTime expects context time, so derive
		// the loop-start time from the first argument, not the second.
		const loopStartTime: FooTime =
			contextSeconds !== undefined
				? fooTimeFromTicks(
						transport.getTicksAtTime(contextSeconds),
						soundingTimeline,
						transport.PPQ,
					)
				: { measure: firstMeasure.index, beat: 0, frame: 0 };

		resetSchedules(loopStartTime);
		signatureService.setSignature(firstMeasure.signature);
		lastSyncedMeasureIndex = firstMeasure.index;
		setTime(loopStartTime);
		setLoopCount(count => count + 1);
		skipListeners.forEach(listener => {
			listener(loopStartTime);
		});
	}

	rewind();

	transport.on('loopStart', handleLoopStart);
	onCleanup(() => {
		transport.off('loopStart', handleLoopStart);
	});

	createEffect(() => {
		transport.bpm.value = tempoService.bpm();
	});

	createEffect(() => {
		loopCount();

		const latestTimeline = untrack(() => timelineService.createTimelineTrack());

		applyLoopWindow(latestTimeline);
	});

	createEffect(() => {
		const id = transport.scheduleRepeat(tick, '4n', 0);
		onCleanup(() => {
			transport.clear(id);
		});
	});

	createEffect(() => {
		const id = transport.scheduleRepeat(processTimeline, '32n', 0);
		onCleanup(() => {
			transport.clear(id);
		});
	});

	return {
		isPlaying,
		time,
		loopCount,
		isLooping: () => loop().on,
		start,
		stop,
		rewind,
		goTo,
		setLoopOn,
		schedule,
		unschedule,
		onSkip,
	};
}
