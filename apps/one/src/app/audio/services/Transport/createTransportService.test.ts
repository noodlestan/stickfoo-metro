import { createRoot } from 'solid-js';
import { beforeEach, expect, it, vi } from 'vitest';

import { scheduledRepeats } from '../../../../test/helpers/transport/scheduledRepeats';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import {
	type TransportHandler,
	transportHandlers,
	transportMock,
	transportTicksMock,
} from '../../../../test/helpers/transport/transportMock';
import type { FooMeasure, FooSignature, FooTime, TimelineTrack } from '../../types';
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
	const { transportMock: mockedTransport } =
		await import('../../../../test/helpers/transport/transportMock');

	return { getTransport: () => mockedTransport };
});

function makeMeasureFixture(overrides: Partial<FooMeasure> = {}): FooMeasure {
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

function makeTimelineFixture(measures: FooMeasure[]): TimelineTrack {
	return { measures, offset: 0 };
}

function makeDefaultTimelineFixture(): TimelineTrack {
	return makeTimelineFixture([
		makeMeasureFixture(),
		makeMeasureFixture({ index: 1, startBeat: 104, end: true }),
	]);
}

function createTimelineServiceDouble(timeline: TimelineTrack): TimelineService {
	return { createTimelineTrack: () => timeline };
}

function makeTransportService(timeline: TimelineTrack = makeDefaultTimelineFixture()) {
	const signatureService = createSignatureService();
	const tempoService = createTempoService();
	const transportService = createTransportService({
		timelineService: createTimelineServiceDouble(timeline),
		signatureService,
		tempoService,
	});

	return { transportService, signatureService, tempoService };
}

function getRepeatCallback(interval: string): (scheduledTime: number) => void {
	const repeat = scheduledRepeats.find(candidate => candidate.interval === interval);

	if (repeat === undefined) {
		throw new Error(`Expected a scheduled repeat for interval "${interval}".`);
	}

	return repeat.callback;
}

function getLoopStartHandler(): TransportHandler {
	const handlers = transportHandlers.loopStart ?? [];
	const handler = handlers[0];

	if (handler === undefined) {
		throw new Error('Expected a loopStart handler to be registered.');
	}

	return handler;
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
	scheduledRepeats.length = 0;

	for (const event of Object.keys(transportHandlers)) {
		delete transportHandlers[event];
	}

	transportMock.position = '100:0:0';
	transportMock.loop = false;
	transportMock.loopStart = '0:0:0';
	transportMock.loopEnd = '0:0:0';
	transportMock.timeSignature = 4;
	transportTicksMock.value = undefined;
	transportBpmMock.value = 120;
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
		signatureService: createSignatureService(),
		tempoService,
	});

	expect(transportBpmMock.value).toBe(132);
});

it('WHEN scheduled ticks arrive it fires beat and eighth schedules only at their divisions', () => {
	const { transportService } = makeTransportService();
	const beatCalls: { currentTime: number; time: FooTime }[] = [];
	const eighthCalls: { currentTime: number; time: FooTime }[] = [];

	transportService.schedule((currentTime, time) => {
		beatCalls.push({ currentTime, time });
	}, 'beat');
	transportService.schedule((currentTime, time) => {
		eighthCalls.push({ currentTime, time });
	}, 'eighth');

	const tick = getRepeatCallback('4n');

	transportMock.position = '100:0:0';
	tick(1);
	expect(beatCalls).toEqual([{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } }]);
	expect(eighthCalls).toEqual([]);

	transportMock.position = '100:0:2';
	tick(1.25);
	expect(beatCalls).toHaveLength(1);
	expect(eighthCalls).toEqual([{ currentTime: 1.25, time: { measure: 0, beat: 0, frame: 0.5 } }]);

	transportMock.position = '101:0:0';
	tick(1.5);
	expect(beatCalls).toEqual([
		{ currentTime: 1, time: { measure: 0, beat: 0, frame: 0 } },
		{ currentTime: 1.5, time: { measure: 0, beat: 1, frame: 0 } },
	]);
	expect(eighthCalls).toEqual([
		{ currentTime: 1.25, time: { measure: 0, beat: 0, frame: 0.5 } },
		{ currentTime: 1.5, time: { measure: 0, beat: 1, frame: 0 } },
	]);

	transportMock.position = '101:0:2';
	tick(1.75);
	expect(beatCalls).toHaveLength(2);
	expect(eighthCalls).toHaveLength(3);
});

it('WHEN the loopStart handler fires it resets schedules, pushes the first signature, increments loopCount, and emits skip listeners', () => {
	const { transportService, signatureService } = makeTransportService();
	const calls: FooTime[] = [];
	const skippedTimes: FooTime[] = [];

	transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');
	transportService.onSkip(time => {
		skippedTimes.push(time);
	});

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
	expect(skippedTimes).toEqual([{ measure: 0, beat: 0, frame: 0 }]);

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
	const skippedTimes: FooTime[] = [];

	transportService.schedule((_currentTime, time) => {
		calls.push(time);
	}, 'beat');
	transportService.onSkip(time => {
		skippedTimes.push(time);
	});

	// Position still reads the last beat (invocation happens lookahead-early).
	// Tone passes (boundary context seconds, elapsed transport seconds); the
	// mock ignores both and returns transportTicksMock, i.e. the wrapped
	// loop-start ticks, so only the first argument drives the derivation.
	transportMock.position = '103:0:2';
	transportTicksMock.value = 100 * 192;

	getLoopStartHandler()(12.5, 60);
	getRepeatCallback('4n')(2);

	expect(skippedTimes).toEqual([{ measure: 0, beat: 0, frame: 0 }]);
	expect(calls).toEqual([{ measure: 0, beat: 0, frame: 0 }]);
});

it('WHEN looping is enabled for the default 4/4 timeline it computes the loop window from the Timeline', async () => {
	const transportService = createTransportService({
		timelineService: makeRealTimelineService({ num: 4, div: 4 }),
		signatureService: createSignatureService(),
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
		signatureService: createSignatureService(),
		tempoService: createTempoService(),
	});

	transportService.setLoopOn(true);

	await vi.waitFor(() => {
		expect(transportMock.loopStart).toBe('100:0:0');
		expect(transportMock.loopEnd).toBe('102:0:0');
	});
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
		signatureService: createSignatureService(),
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
		signatureService,
		tempoService: createTempoService(),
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
			signatureService: createSignatureService(),
			tempoService: createTempoService(),
		});

		return disposeService;
	});

	dispose();

	expect(transportClearMock).toHaveBeenCalledTimes(2);
	expect(transportOffMock).toHaveBeenCalledOnce();
	expect(transportOffMock.mock.calls[0]?.[0]).toBe('loopStart');
});
