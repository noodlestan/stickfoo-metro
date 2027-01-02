import { createEffect, createSignal, onCleanup, untrack } from 'solid-js';
import { getDraw, getTransport } from 'tone';

import { findFirstMeasure } from '../../time/findFirstMeasure';
import { findMeasure } from '../../time/findMeasure';
import { getLoopWindow } from '../../time/getLoopWindow';
import {
	addInterval,
	fooTimeFromTicks,
	fromToneTime,
	nextDivision,
	toToneTime,
} from '../../time/utils';
import type {
	FooInterval,
	FooMeasure,
	FooSignature,
	FooTime,
	TimelineTrack,
	TransportLoop,
} from '../../types';

import {
	TRANSPORT_MAX_FIRES_PER_TICK,
	TRANSPORT_MAX_TONE_TIME,
	TRANSPORT_START,
} from './constants';
import type {
	SoundingSignatureListener,
	TransportFunction,
	TransportSchedule,
	TransportService,
	TransportServiceDependencies,
} from './types';

export function createTransportService(
	dependencies: TransportServiceDependencies,
): TransportService {
	const { timelineService, tempoService } = dependencies;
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

	const soundingSignatureListeners = new Set<SoundingSignatureListener>();

	let soundingTimeline: TimelineTrack = timelineService.createTimelineTrack();
	let lastSyncedMeasureIndex: number | undefined;

	function notifySoundingSignature(signature: FooSignature): void {
		for (const listener of soundingSignatureListeners) {
			listener(signature);
		}
	}

	function onSoundingSignature(listener: SoundingSignatureListener): () => void {
		soundingSignatureListeners.add(listener);

		return () => {
			soundingSignatureListeners.delete(listener);
		};
	}

	function syncSignature(measure: FooMeasure): void {
		if (measure.index === lastSyncedMeasureIndex) {
			return;
		}

		lastSyncedMeasureIndex = measure.index;
		notifySoundingSignature(measure.signature);
	}

	function syncSoundingSignature(): void {
		if (isPlaying()) {
			return;
		}

		soundingTimeline = timelineService.createTimelineTrack();
		const measure = findMeasure(soundingTimeline, time().measure);

		if (measure) {
			lastSyncedMeasureIndex = undefined;
			syncSignature(measure);
		}
	}

	function setLoopOn(on: boolean): void {
		setLoop(previousLoop => ({ ...previousLoop, on }));
	}

	function applyLoopWindow(timeline: TimelineTrack): void {
		if (loop().on) {
			const loopWindow = getLoopWindow(timeline);

			// Tone stamps `loop` into a TimelineValue at now() (lookAhead-shifted)
			// and evaluates it per tickTime, so set the loop points first and
			// enable looping last: in-flight ticks must never see the new loop
			// state paired with the previous points.
			transport.loopStart = `${loopWindow.startBeat}:0:0`;
			transport.loopEnd = `${loopWindow.endBeat}:0:0`;
			transport.loop = true;
		} else {
			transport.loop = false;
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
		notifySoundingSignature(measure.signature);
		lastSyncedMeasureIndex = measure.index;
		resetSchedules(target);
	}

	function rewind(): void {
		jumpToTime(TRANSPORT_START);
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

	function processTimeline(seconds?: number, deferSignatureToDraw = false) {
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
			if (seconds !== undefined) {
				// Callbacks run lookahead-early, so defer applying the UI time
				// to its audio time. The tick path still syncs the signature
				// immediately (firing logic reads it); the sync tracker makes
				// the Draw-side sync on the 32n path idempotent.
				getDraw().schedule(() => {
					setTime(currentTime);

					if (deferSignatureToDraw) {
						syncSignature(measure);
					}
				}, seconds);

				if (!deferSignatureToDraw) {
					syncSignature(measure);
				}
			} else {
				setTime(currentTime);
				syncSignature(measure);
			}
		}

		return {
			timeline,
			time: currentTime,
			measure,
		};
	}

	function quartersOfTime(timeline: TimelineTrack, time: FooTime): number | undefined {
		const measure = findMeasure(timeline, time.measure);

		if (!measure) {
			return undefined;
		}

		return measure.startBeat + (time.beat + time.frame) * (4 / measure.signature.div);
	}

	function tick(currentTime: number): void {
		const { timeline, time: tickTime, measure } = processTimeline(currentTime);

		// Tone wraps ticks before invoking events while looping, so the
		// post-roll end measure is only reachable (and pauses) with loop off.
		if (!measure || (!loop().on && measure.end && tickTime.beat > 0)) {
			transport.pause();
			setIsPlaying(false);

			return;
		}

		const tickQuarters = quartersOfTime(timeline, tickTime);
		const secondsPerQuarter = 60 / tempoService.bpm();

		for (const schedule of schedules) {
			let fires = 0;

			// Fire every step in the upcoming quarter window
			// [tickQuarters, tickQuarters + 1) so sub-quarter steps get future
			// audio times at invocation. Steps before the window are lag
			// catch-up and fire once with their (past) calculated times. The
			// exclusive upper bound leaves the boundary step to the next tick
			// (or to the loop-start reset at a wrap), so nothing fires twice.
			while (fires < TRANSPORT_MAX_FIRES_PER_TICK) {
				const stepTime = schedule.next;
				const stepMeasure = findMeasure(timeline, stepTime.measure);

				// The post-roll end measure is not sounding: never fire its
				// steps (loop-off pause semantics / loop wrap reset govern).
				if (!stepMeasure || stepMeasure.end) {
					break;
				}

				const stepQuarters = quartersOfTime(timeline, stepTime);

				if (
					stepQuarters === undefined ||
					tickQuarters === undefined ||
					stepQuarters >= tickQuarters + 1
				) {
					break;
				}

				const stepAudioSeconds = currentTime + (stepQuarters - tickQuarters) * secondsPerQuarter;

				schedule.fn(stepAudioSeconds, stepTime);
				schedule.next = addInterval(timeline, stepTime, schedule.interval);
				fires += 1;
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
		notifySoundingSignature(firstMeasure.signature);
		lastSyncedMeasureIndex = firstMeasure.index;

		// Defer the UI time to the boundary's audio time; the signature above
		// stays immediate because audio steps in the same tick need it.
		if (contextSeconds !== undefined) {
			getDraw().schedule(() => {
				setTime(loopStartTime);
			}, contextSeconds);
		} else {
			setTime(loopStartTime);
		}
		setLoopCount(count => count + 1);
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
		const id = transport.scheduleRepeat(
			seconds => {
				processTimeline(seconds, true);
			},
			'32n',
			0,
		);
		onCleanup(() => {
			transport.clear(id);
		});
	});

	return {
		isPlaying,
		time,
		loopCount,
		syncSoundingSignature,
		soundingTimeline: () => soundingTimeline,
		onSoundingSignature,
		start,
		stop,
		rewind,
		setLoopOn,
		schedule,
		unschedule,
	};
}
