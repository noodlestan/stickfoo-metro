import { createRoot } from 'solid-js';
import { beforeEach, expect, it, vi } from 'vitest';

import {
	makeDefaultTimelineFixture,
	makeMeasureFixture,
	makeTimelineFixture,
} from '../../../../test/helpers/timeline/makeTimelineFixture';
import {
	getLoopStartHandler,
	getRepeatCallback,
} from '../../../../test/helpers/transport/getRepeatCallback';
import { resetTransportMock } from '../../../../test/helpers/transport/resetTransportMock';
import { scheduledRepeats } from '../../../../test/helpers/transport/scheduledRepeats';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import {
	transportHandlers,
	transportMock,
	transportTicksMock,
} from '../../../../test/helpers/transport/transportMock';
import type { FooSignature, FooTime, TimelineTrack } from '../../types';
import { createSignatureService } from '../Signature';
import { createSongService } from '../Song';
import { createSongPartsService } from '../SongParts';
import { createTempoService } from '../Tempo';
import { createTimelineService } from '../Timeline';
import type { TimelineService } from '../Timeline/types';

import { createTransportService } from './index';

const transportClearMock = vi.mocked(transportMock.clear);
const transportOffMock = vi.mocked(transportMock.off);
const transportPauseMock = vi.mocked(transportMock.pause);
const transportStartMock = vi.mocked(transportMock.start);
const transportStopMock = vi.mocked(transportMock.stop);

vi.mock('tone', async () => {
	const { drawMock, transportMock: mockedTransport } =
		await import('../../../../test/helpers/transport/transportMock');

	return { getDraw: () => drawMock, getTransport: () => mockedTransport };
});

function createTimelineServiceDouble(timeline: TimelineTrack): TimelineService {
	return { createTimelineTrack: () => timeline };
}

function makeTransportService(timeline: TimelineTrack = makeDefaultTimelineFixture()) {
	const signatureService = createSignatureService();
	const tempoService = createTempoService();
	const transportService = createTransportService({
		timelineService: createTimelineServiceDouble(timeline),
		tempoService,
	});

	transportService.onSoundingSignature(signature => {
		signatureService.setSignature(signature);
	});

	return { transportService, signatureService, tempoService };
}

function makeSongTransportService(initialSignature: FooSignature) {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData({
		parts: [{ id: 'metro', name: 'metro', signature: initialSignature }],
		arrangement: [{ part: 'metro', repeat: 1 }],
		loop: {
			on: true,
			start: { measure: 0, beat: 0, frame: 0 },
			end: { measure: 1, beat: 0, frame: 0 },
		},
	});

	const signatureService = createSignatureService();
	const tempoService = createTempoService();

	tempoService.setBpm(60);

	const transportService = createTransportService({
		timelineService: createTimelineService({
			songService,
			signatureService: createSignatureService({ songService }),
		}),
		tempoService,
	});

	transportService.onSoundingSignature(signature => {
		signatureService.setSignature(signature);
	});

	return { transportService, songService, signatureService, tempoService };
}

function makeRealTimelineService(signature: FooSignature): TimelineService {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData({
		parts: [{ id: 'metro', name: 'metro', signature }],
		arrangement: [{ part: 'metro', repeat: 1 }],
		loop: {
			on: true,
			start: { measure: 0, beat: 0, frame: 0 },
			end: { measure: 1, beat: 0, frame: 0 },
		},
	});

	const signatureService = createSignatureService({ songService });

	return createTimelineService({ songService, signatureService });
}

beforeEach(() => {
	vi.clearAllMocks();
	resetTransportMock({ resetBpm: true });
});

it('WHEN the service is created it registers both repeats, rewinds, and registers one loopStart handler without starting', () => {
	transportMock.position = '103:0:0';

	makeTransportService();

	expect(scheduledRepeats.map(repeat => repeat.interval)).toEqual(['4n', '32n']);
	expect(transportMock.timeSignature).toBe(1);
	expect(transportMock.position).toBe('100:0:0');
	expect(transportHandlers.loopStart).toHaveLength(1);
	expect(transportStartMock).not.toHaveBeenCalled();
});

it('WHEN the tempo changes it reaches the transport without restarting playback', async () => {
	const { tempoService } = makeTransportService();

	expect(transportBpmMock.value).toBe(100);

	tempoService.setBpm(140);

	await vi.waitFor(() => {
		expect(transportBpmMock.value).toBe(140);
	});
	expect(transportStartMock).not.toHaveBeenCalled();
});

it('WHEN the service is created with a custom tempo it applies that BPM on creation', () => {
	const tempoService = createTempoService();
	tempoService.setBpm(132);

	createTransportService({
		timelineService: createTimelineServiceDouble(makeDefaultTimelineFixture()),
		tempoService,
	});

	expect(transportBpmMock.value).toBe(132);
});

it('WHEN scheduled ticks arrive it fires beat and eighth schedules only at their divisions', () => {
	const { transportService, tempoService } = makeTransportService();

	tempoService.setBpm(60);

	const beatCalls: { currentTime: number; time: FooTime }[] = [];
	const eighthCalls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		beatCalls.push({ currentTime, time });
	}, 'beat');
	transportService.schedule((currentTime, time) => {
		eighthCalls.push({ currentTime, time });
	}, 'eighth');

	const tick = getRepeatCallback('4n');

	// Each 4n tick fires the steps in its upcoming quarter window: the tick
	// at 100 fires the eighth step at +0.5q with a future audio time.
	transportMock.position = '100:0:0';
	tick(1);
	expect(beatCalls).toEqual([{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } }]);
	expect(eighthCalls).toEqual([{ currentTime: 1.5, time: { measure: 0, beat: 0, frame: 0.5 } }]);

	transportMock.position = '101:0:0';
	tick(2);
	expect(beatCalls).toEqual([
		{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 2, time: { measure: 0, beat: 1, frame: 0 } },
	]);
	expect(eighthCalls).toEqual([
		{ currentTime: 1.5, time: { measure: 0, beat: 0, frame: 0.5 } },
		{ currentTime: 2, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 2.5, time: { measure: 0, beat: 1, frame: 0.5 } },
	]);

	transportMock.position = '102:0:0';
	tick(3);
	transportMock.position = '103:0:0';
	tick(4);

	expect(beatCalls).toHaveLength(4);
	expect(eighthCalls).toEqual([
		{ currentTime: 1.5, time: { measure: 0, beat: 0, frame: 0.5 } },
		{ currentTime: 2, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 2.5, time: { measure: 0, beat: 1, frame: 0.5 } },
		{ currentTime: 3, time: { measure: 0, beat: 2, frame: 0 } },
		{ currentTime: 3.5, time: { measure: 0, beat: 2, frame: 0.5 } },
		{ currentTime: 4, time: { measure: 0, beat: 3, frame: 0 } },
		{ currentTime: 4.5, time: { measure: 0, beat: 3, frame: 0.5 } },
	]);
});

it('WHEN the timeline is div 8 it fires every eighth beat step in the upcoming tick window in order with per-step audio times', () => {
	const timeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 4, div: 8 }, beats: 2 }),
		makeMeasureFixture({
			index: 1,
			startBeat: 102,
			beats: 2,
			end: true,
			signature: { num: 4, div: 8 },
		}),
	]);
	const { transportService, tempoService } = makeTransportService(timeline);

	tempoService.setBpm(60);

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	// The tick at 0q fires the steps at 0q and 0.5q, the tick at 1q fires
	// 1.0q and 1.5q; every audio time is >= its tick's scheduled time.
	transportMock.position = '100:0:0';
	tick(10);
	expect(calls).toEqual([
		{ currentTime: 10, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 10.5, time: { measure: 0, beat: 1, frame: 0 } },
	]);

	transportMock.position = '101:0:0';
	tick(11);
	expect(calls).toHaveLength(4);

	// The step at 102 is the post-roll end measure: it must not fire.
	transportMock.position = '102:0:0';
	tick(12);

	expect(calls).toEqual([
		{ currentTime: 10, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 10.5, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 11, time: { measure: 0, beat: 2, frame: 0 } },
		{ currentTime: 11.5, time: { measure: 0, beat: 3, frame: 0 } },
	]);

	const audioTimes = calls.map(call => call.currentTime);

	expect(audioTimes).toEqual([...audioTimes].sort((a, b) => a - b));
	expect(new Set(calls.map(call => JSON.stringify(call.time))).size).toBe(calls.length);
});

it('WHEN the timeline is div 16 it fires every sixteenth beat step exactly once with monotonic audio times', () => {
	const makeDiv16Measure = (index: number) =>
		makeMeasureFixture({
			index,
			startBeat: 100 + index,
			beats: 1,
			signature: { num: 4, div: 16 },
			...(index === 4 ? { end: true } : {}),
		});
	const timeline = makeTimelineFixture([0, 1, 2, 3, 4].map(makeDiv16Measure));
	const { transportService, tempoService } = makeTransportService(timeline);

	tempoService.setBpm(60);

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	for (let quarter = 0; quarter <= 4; quarter += 1) {
		transportMock.position = `${100 + quarter}:0:0`;
		tick(20 + quarter);
	}

	const expected: { currentTime: number; time: FooTime }[] = [];

	for (let measure = 0; measure < 4; measure += 1) {
		for (let beat = 0; beat < 4; beat += 1) {
			expected.push({
				currentTime: 20 + measure + beat * 0.25,
				time: { measure, beat, frame: 0 },
			});
		}
	}
	// The tick at 104 lands in the post-roll end measure, whose beat-0 step
	// must not fire: exactly the 16 sounding steps fire, none twice.
	expect(calls).toHaveLength(16);
	expect(calls).toEqual(expected);

	const audioTimes = calls.map(call => call.currentTime);

	expect(audioTimes).toEqual([...audioTimes].sort((a, b) => a - b));
	expect(new Set(calls.map(call => JSON.stringify(call.time))).size).toBe(calls.length);
});

it('WHEN the timeline is div 2 it fires beats at two-quarter intervals with correct audio times', () => {
	const timeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 4, div: 2 }, beats: 8 }),
		makeMeasureFixture({
			index: 1,
			startBeat: 108,
			beats: 8,
			end: true,
			signature: { num: 4, div: 2 },
		}),
	]);
	const { transportService, tempoService } = makeTransportService(timeline);

	tempoService.setBpm(60);

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(30);
	transportMock.position = '101:0:0';
	tick(31);
	expect(calls).toHaveLength(1);

	transportMock.position = '102:0:0';
	tick(32);
	transportMock.position = '103:0:0';
	tick(33);
	expect(calls).toHaveLength(2);

	transportMock.position = '104:0:0';
	tick(34);

	expect(calls).toEqual([
		{ currentTime: 30, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 32, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 34, time: { measure: 0, beat: 2, frame: 0 } },
	]);
});

it('WHEN a tick jumps forward two beats it fires both missed steps with their scheduled audio times', () => {
	const { transportService, tempoService } = makeTransportService();

	tempoService.setBpm(60);

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(40);
	transportMock.position = '102:0:0';
	tick(42);

	expect(calls).toEqual([
		{ currentTime: 40, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 41, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 42, time: { measure: 0, beat: 2, frame: 0 } },
	]);

	// Only the missed step's calculated audio time is in the past (before
	// the jumping tick's scheduled time 42); the boundary step is at 42.
	expect(calls[1]?.currentTime).toBeLessThan(42);
});

it('WHEN a tick lands in the end measure while looping is on it does not pause', () => {
	const { transportService } = makeTransportService();

	transportService.setLoopOn(true);
	transportService.start();

	transportMock.position = '105:0:0';
	getRepeatCallback('4n')(2);

	expect(transportPauseMock).not.toHaveBeenCalled();
	expect(transportService.isPlaying()).toBe(true);
});

it('WHEN the loopStart handler fires it resets schedules, pushes the first signature, increments loopCount', () => {
	const { transportService, signatureService } = makeTransportService();
	const calls: FooTime[] = [];

	transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(1);
	transportMock.position = '101:0:0';
	tick(1.5);
	expect(calls).toHaveLength(2);

	signatureService.setSignature({ num: 2, div: 4 });
	transportMock.position = '100:0:0';
	getLoopStartHandler()(1, 60);

	expect(signatureService.num()).toBe(4);
	expect(signatureService.div()).toBe(4);
	expect(transportService.loopCount()).toBe(1);

	transportMock.position = '100:0:0';
	tick(2);
	expect(calls).toEqual([
		{ measure: 0, beat: 0, frame: 0 },
		{ measure: 0, beat: 1, frame: 0 },
		{ measure: 0, beat: 0, frame: 0 },
	]);
});

it('WHEN the loop wraps it derives the loop-start time from the first loopStart argument, not the pre-wrap position', () => {
	const { transportService } = makeTransportService();
	const calls: FooTime[] = [];

	transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');

	// Position still reads the last beat (invocation happens lookahead-early).
	// Tone passes (boundary context seconds, elapsed transport seconds); the
	// mock ignores both and returns transportTicksMock, i.e. the wrapped
	// loop-start ticks, so only the first argument drives the derivation.
	transportMock.position = '103:0:2';
	transportTicksMock.value = 100 * 192;

	getLoopStartHandler()(12.5, 60);
	getRepeatCallback('4n')(2);

	expect(calls).toEqual([{ measure: 0, beat: 0, frame: 0 }]);
});

it('WHEN looping wraps twice THEN each boundary tick fires the downbeat exactly once per bar', () => {
	const { transportService, tempoService } = makeTransportService();

	tempoService.setBpm(60);
	transportService.setLoopOn(true);
	transportService.start();

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');
	const loopStart = getLoopStartHandler();

	function tickBar(startSeconds: number): void {
		for (let quarter = 0; quarter < 4; quarter += 1) {
			transportMock.position = `${100 + quarter}:0:0`;
			tick(startSeconds + quarter);
		}
	}

	function wrap(contextSeconds: number): void {
		transportMock.position = '100:0:0';
		loopStart(contextSeconds, 240);
	}

	tickBar(0);
	wrap(4);
	tickBar(4);
	wrap(8);
	tickBar(8);

	// The last tick of a bar ends its window at the loop end (exclusive), so
	// only the reset boundary tick fires the downbeat: once per bar, never
	// duplicated at the wrap.
	const downbeats = calls.filter(
		call => call.time.measure === 0 && call.time.beat === 0 && call.time.frame === 0,
	);

	expect(downbeats.map(call => call.currentTime)).toEqual([0, 4, 8]);
	expect(calls).toHaveLength(12);
	expect(transportService.loopCount()).toBe(2);
});

it('WHEN looping is enabled for the default 4/4 timeline it computes the loop window from the Timeline', async () => {
	const transportService = createTransportService({
		timelineService: makeRealTimelineService({ num: 4, div: 4 }),
		tempoService: createTempoService(),
	});

	transportService.setLoopOn(true);

	await vi.waitFor(() => {
		expect(transportMock.loop).toBe(true);
		expect(transportMock.loopStart).toBe('100:0:0');
		expect(transportMock.loopEnd).toBe('104:0:0');
	});

	transportService.setLoopOn(false);

	await vi.waitFor(() => {
		expect(transportMock.loopEnd).toBe('99999:0:0');
	});
});

it('WHEN looping is enabled for a single 4/8 measure it computes a two-quarter loop window', async () => {
	const transportService = createTransportService({
		timelineService: makeRealTimelineService({ num: 4, div: 8 }),
		tempoService: createTempoService(),
	});

	transportService.setLoopOn(true);

	await vi.waitFor(() => {
		expect(transportMock.loopStart).toBe('100:0:0');
		expect(transportMock.loopEnd).toBe('102:0:0');
	});
});

it('WHEN a signature is edited while stopped and syncSoundingSignature is called THEN it pushes the new sounding signature and timeline', () => {
	const { transportService, songService, signatureService } = makeSongTransportService({
		num: 4,
		div: 4,
	});

	songService.updatePartSignature('metro', { num: 3, div: 4 });
	transportService.syncSoundingSignature();

	const firstMeasure = transportService
		.soundingTimeline()
		.measures.find(measure => measure.index === 0 && !measure.end);

	expect(signatureService.num()).toBe(3);
	expect(firstMeasure?.signature).toEqual({ num: 3, div: 4 });
});

it('WHEN a signature is edited while playing and syncSoundingSignature is called THEN it is a no-op until loopStart', () => {
	const { transportService, songService, signatureService } = makeSongTransportService({
		num: 4,
		div: 4,
	});

	transportService.start();

	songService.updatePartSignature('metro', { num: 3, div: 4 });
	transportService.syncSoundingSignature();

	const soundingMeasureBeforeLoop = transportService
		.soundingTimeline()
		.measures.find(measure => measure.index === 0 && !measure.end);

	expect(signatureService.num()).toBe(4);
	expect(soundingMeasureBeforeLoop?.signature).toEqual({ num: 4, div: 4 });

	transportMock.position = '100:0:0';
	getLoopStartHandler()(1, 60);

	const soundingMeasureAfterLoop = transportService
		.soundingTimeline()
		.measures.find(measure => measure.index === 0 && !measure.end);

	expect(signatureService.num()).toBe(3);
	expect(soundingMeasureAfterLoop?.signature).toEqual({ num: 3, div: 4 });
});

it('WHEN a signature is edited while stopped THEN Start reapplies the loop window', async () => {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData({
		parts: [{ id: 'metro', name: 'metro', signature: { num: 4, div: 4 } }],
		arrangement: [{ part: 'metro', repeat: 1 }],
		loop: {
			on: true,
			start: { measure: 0, beat: 0, frame: 0 },
			end: { measure: 1, beat: 0, frame: 0 },
		},
	});

	const transportService = createTransportService({
		timelineService: createTimelineService({
			songService,
			signatureService: createSignatureService({ songService }),
		}),
		tempoService: createTempoService(),
	});

	transportService.setLoopOn(true);

	await vi.waitFor(() => {
		expect(transportMock.loopEnd).toBe('104:0:0');
	});

	songService.updatePartSignature('metro', { num: 3, div: 4 });
	transportService.start();

	expect(transportMock.loopEnd).toBe('103:0:0');

	transportService.stop();
	songService.updatePartSignature('metro', { num: 4, div: 4 });
	transportService.start();

	expect(transportMock.loopEnd).toBe('104:0:0');
});

it('WHEN div is edited from 4 to 8 while stopped THEN start applies the two-quarter loop window and beat steps advance per eighth', async () => {
	const { transportService, songService } = makeSongTransportService({ num: 4, div: 4 });

	transportService.setLoopOn(true);

	await vi.waitFor(() => {
		expect(transportMock.loopEnd).toBe('104:0:0');
	});

	songService.updatePartSignature('metro', { num: 4, div: 8 });
	transportService.start();

	expect(transportMock.loopEnd).toBe('102:0:0');

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(1);
	transportMock.position = '100:0:2';
	tick(1.5);
	transportMock.position = '101:0:0';
	tick(2);
	transportMock.position = '101:0:2';
	tick(2.5);

	expect(calls).toEqual([
		{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 1.5, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 2, time: { measure: 0, beat: 2, frame: 0 } },
		{ currentTime: 2.5, time: { measure: 0, beat: 3, frame: 0 } },
	]);
});

it('WHEN div is edited from 4 to 8 while playing THEN the loop window applies at the wrap and beat steps advance per eighth', async () => {
	const { transportService, songService } = makeSongTransportService({ num: 4, div: 4 });

	transportService.setLoopOn(true);
	transportService.start();

	await vi.waitFor(() => {
		expect(transportMock.loopEnd).toBe('104:0:0');
	});

	const calls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		calls.push({ currentTime, time });
	}, 'beat');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(1);

	songService.updatePartSignature('metro', { num: 4, div: 8 });

	// Queued edits apply at the wrap, not immediately.
	expect(transportMock.loopEnd).toBe('104:0:0');

	// Tone-style wrap: (boundary context seconds, elapsed transport seconds),
	// position still pre-wrap, ticks derive from the loop-start ticks.
	transportMock.position = '104:0:0';
	transportTicksMock.value = 100 * 192;
	getLoopStartHandler()(5, 240);
	transportTicksMock.value = undefined;

	await vi.waitFor(() => {
		expect(transportMock.loopEnd).toBe('102:0:0');
	});

	transportMock.position = '100:0:0';
	tick(5);
	transportMock.position = '100:0:2';
	tick(5.5);
	transportMock.position = '101:0:0';
	tick(6);

	// The tick at 101 also fires the upcoming 101.5 step in its window.
	expect(calls).toEqual([
		{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 5, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 5.5, time: { measure: 0, beat: 1, frame: 0 } },
		{ currentTime: 6, time: { measure: 0, beat: 2, frame: 0 } },
		{ currentTime: 6.5, time: { measure: 0, beat: 3, frame: 0 } },
	]);
});

it('WHEN the service stops it pauses, rewinds to the start, and pushes the first measure signature without stopping Tone transport', () => {
	const { transportService, signatureService } = makeTransportService();

	transportService.start();
	signatureService.setSignature({ num: 2, div: 4 });
	transportMock.position = '102:0:0';
	transportService.stop();

	expect(transportPauseMock).toHaveBeenCalledOnce();
	expect(transportStopMock).not.toHaveBeenCalled();
	expect(transportMock.position).toBe('100:0:0');
	expect(transportService.isPlaying()).toBe(false);
	expect(signatureService.num()).toBe(4);
	expect(signatureService.div()).toBe(4);
});

it('WHEN start is called from stopped after the timeline signature changes THEN it pushes the new signature immediately', () => {
	let currentTimeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 4, div: 4 } }),
		makeMeasureFixture({ index: 1, startBeat: 104, end: true, signature: { num: 4, div: 4 } }),
	]);
	const timelineService: TimelineService = { createTimelineTrack: () => currentTimeline };
	const signatureService = createSignatureService();
	const transportService = createTransportService({
		timelineService,
		tempoService: createTempoService(),
	});

	transportService.onSoundingSignature(signature => {
		signatureService.setSignature(signature);
	});

	expect(signatureService.num()).toBe(4);

	currentTimeline = makeTimelineFixture([
		makeMeasureFixture({ beats: 3, signature: { num: 3, div: 4 } }),
		makeMeasureFixture({
			index: 1,
			startBeat: 103,
			beats: 3,
			end: true,
			signature: { num: 3, div: 4 },
		}),
	]);

	transportService.start();

	expect(signatureService.num()).toBe(3);
	expect(signatureService.div()).toBe(4);
});

it('WHEN ticks arrive it changes the signature store on entering a measure, regardless of frame, and only once per measure', () => {
	const timeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 4, div: 4 } }),
		makeMeasureFixture({
			index: 1,
			startBeat: 104,
			beats: 3,
			signature: { num: 3, div: 4 },
		}),
		makeMeasureFixture({
			index: 2,
			startBeat: 107,
			beats: 3,
			end: true,
			signature: { num: 3, div: 4 },
		}),
	]);
	const { signatureService } = makeTransportService(timeline);
	const tick = getRepeatCallback('4n');

	signatureService.setSignature({ num: 2, div: 4 });

	// Still inside the already-synced first measure: no push before entering
	// the next measure, even at the exact barline position.
	transportMock.position = '100:0:2';
	tick(1);
	expect(signatureService.num()).toBe(2);

	transportMock.position = '100:0:0';
	tick(1.25);
	expect(signatureService.num()).toBe(2);

	// Entering measure 1 mid-frame pushes that measure's signature.
	transportMock.position = '104:0:2';
	tick(1.5);
	expect(signatureService.num()).toBe(3);
	expect(signatureService.div()).toBe(4);

	// Further ticks inside measure 1 do not re-push.
	signatureService.setSignature({ num: 2, div: 4 });
	transportMock.position = '105:0:0';
	tick(1.75);
	expect(signatureService.num()).toBe(2);

	// Entering measure 2 mid-frame pushes again.
	transportMock.position = '107:0:2';
	tick(2);
	expect(signatureService.num()).toBe(3);
	expect(signatureService.div()).toBe(4);
});

it('WHEN a listener is registered THEN start emits the first measure signature synchronously', () => {
	const timeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 3, div: 4 }, beats: 3 }),
		makeMeasureFixture({
			index: 1,
			startBeat: 103,
			beats: 3,
			end: true,
			signature: { num: 3, div: 4 },
		}),
	]);
	const { transportService } = makeTransportService(timeline);
	const emitted: FooSignature[] = [];

	transportService.onSoundingSignature(signature => {
		emitted.push(signature);
	});

	transportService.start();

	expect(emitted).toEqual([{ num: 3, div: 4 }]);
});

it('WHEN a tick enters a new measure THEN listeners receive the signature before scheduled steps fire', () => {
	const timeline = makeTimelineFixture([
		makeMeasureFixture({ signature: { num: 4, div: 4 } }),
		makeMeasureFixture({
			index: 1,
			startBeat: 104,
			beats: 3,
			signature: { num: 3, div: 4 },
		}),
		makeMeasureFixture({
			index: 2,
			startBeat: 107,
			beats: 3,
			end: true,
			signature: { num: 3, div: 4 },
		}),
	]);
	const { transportService, signatureService } = makeTransportService(timeline);
	const observed: number[] = [];

	transportMock.position = '104:0:0';
	transportService.schedule(() => {
		observed.push(signatureService.num());
	}, 'beat');
	transportMock.position = '104:0:0';

	getRepeatCallback('4n')(2);

	expect(observed).toEqual([3]);
});

it('WHEN a listener is unsubscribed THEN it receives no further signatures while other listeners still do', () => {
	const { transportService, songService } = makeSongTransportService({ num: 4, div: 4 });
	const first: FooSignature[] = [];
	const second: FooSignature[] = [];
	const unsubscribe = transportService.onSoundingSignature(signature => {
		first.push(signature);
	});
	transportService.onSoundingSignature(signature => {
		second.push(signature);
	});

	unsubscribe();
	songService.updatePartSignature('metro', { num: 3, div: 4 });
	transportService.syncSoundingSignature();

	expect(first).toEqual([]);
	expect(second).toEqual([{ num: 3, div: 4 }]);
});

it('WHEN a schedule is unscheduled it stops firing and unscheduling an unknown id is a no-op', () => {
	const { transportService } = makeTransportService();
	const calls: FooTime[] = [];
	const id = transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');
	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(1);
	expect(calls).toHaveLength(1);

	transportService.unschedule(id);
	transportService.unschedule(999);

	transportMock.position = '101:0:0';
	tick(1.5);
	expect(calls).toHaveLength(1);
});

it('WHEN a tick reaches the end measure with looping off it pauses without firing schedules', () => {
	const { transportService } = makeTransportService();
	const calls: FooTime[] = [];

	transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');
	transportService.setLoopOn(false);
	transportService.start();
	transportMock.position = '105:0:0';
	getRepeatCallback('4n')(2);

	expect(transportPauseMock).toHaveBeenCalled();
	expect(transportService.isPlaying()).toBe(false);
	expect(calls).toEqual([]);
});

it('WHEN the service is disposed it clears both repeats and removes the loopStart handler', () => {
	const dispose = createRoot(disposeService => {
		createTransportService({
			timelineService: createTimelineServiceDouble(makeDefaultTimelineFixture()),
			tempoService: createTempoService(),
		});

		return disposeService;
	});

	dispose();

	expect(transportClearMock).toHaveBeenCalledTimes(2);
	expect(transportOffMock).toHaveBeenCalledOnce();
	expect(transportOffMock.mock.calls[0]?.[0]).toBe('loopStart');
});
