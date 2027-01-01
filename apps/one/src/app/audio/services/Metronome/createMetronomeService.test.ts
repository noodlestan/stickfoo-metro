import type { Sampler } from 'tone';
import { beforeEach, expect, it, vi } from 'vitest';

import { ToneSamplerDouble } from '../../../../test/helpers/sampler/ToneSamplerDouble';
import { contextResumeMock } from '../../../../test/helpers/tone/contextResumeMock';
import { scheduledRepeats } from '../../../../test/helpers/transport/scheduledRepeats';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import { transportHandlers, transportMock } from '../../../../test/helpers/transport/transportMock';
import type { FooMeasure, TimelineTrack } from '../../types';
import { MEASURE_START_SAMPLE_SLOT, ORDINARY_SAMPLE_SLOT, createSamplerService } from '../Sampler';
import { createSignatureService } from '../Signature';
import { createTempoService } from '../Tempo';
import type { TimelineService } from '../Timeline/types';
import { createToneService } from '../Tone';
import { createTransportService } from '../Transport';

import { createMetronomeService } from './index';

const samplerMocks: ToneSamplerDouble[] = [];

class RecordingSamplerDouble extends ToneSamplerDouble {
	constructor(sampleMap: Record<string, string | AudioBuffer>, options: { onload: () => void }) {
		super(sampleMap, options);
		samplerMocks.push(this);
	}
}

function createSamplerServiceDouble() {
	return createSamplerService({ Sampler: RecordingSamplerDouble as unknown as typeof Sampler });
}

const transportPauseMock = vi.mocked(transportMock.pause);
const transportStartMock = vi.mocked(transportMock.start);

vi.mock('tone', async () => {
	const [samplerDoubles, toneMocks, transportMocks] = await Promise.all([
		import('../../../../test/helpers/sampler/ToneSamplerDouble'),
		import('../../../../test/helpers/tone/contextMock'),
		import('../../../../test/helpers/transport/transportMock'),
	]);

	return {
		context: toneMocks.contextMock,
		Sampler: samplerDoubles.ToneSamplerDouble,
		getTransport: () => transportMocks.transportMock,
	};
});

function makeMeasureFixture(overrides: Partial<FooMeasure> = {}): FooMeasure {
	return {
		index: 0,
		part: 'metro',
		signature: { num: 8, div: 8 },
		beats: 8,
		startBeat: 100,
		partIndex: 0,
		arrangementIndex: 0,
		repeat: 1,
		...overrides,
	};
}

function makeTimelineFixture(): TimelineTrack {
	return {
		measures: [
			makeMeasureFixture(),
			makeMeasureFixture({ index: 1, startBeat: 108, beats: 8, end: true }),
		],
		offset: 0,
	};
}

function createTimelineServiceDouble(): TimelineService {
	const timeline = makeTimelineFixture();

	return { createTimelineTrack: () => timeline };
}

function makeMetronomeService(options: { bpm?: number; signatureNum?: number } = {}) {
	const tempoService = createTempoService();

	if (options.bpm !== undefined) {
		tempoService.setBpm(options.bpm);
	}

	const signatureService = createSignatureService();

	if (options.signatureNum !== undefined) {
		signatureService.setNum(options.signatureNum);
		signatureService.setDiv(8);
	}

	const samplerService = createSamplerServiceDouble();
	const transportService = createTransportService({
		timelineService: createTimelineServiceDouble(),
		signatureService: createSignatureService(),
		tempoService,
	});
	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService,
		signatureService,
		samplerService,
		transportService,
	});

	return { metronomeService, samplerService, signatureService, tempoService, transportService };
}

function getTickCallback(): (scheduledTime: number) => void {
	const repeat = scheduledRepeats.find(candidate => candidate.interval === '4n');

	if (repeat === undefined) {
		throw new Error('Expected a 4n repeat to tick the transport.');
	}

	return repeat.callback;
}

function tickAt(position: string, currentTime: number): void {
	transportMock.position = position;
	getTickCallback()(currentTime);
}

function fireLoopStart(): void {
	const handlers = transportHandlers.loopStart ?? [];
	const handler = handlers[0];

	if (handler === undefined) {
		throw new Error('Expected a loopStart handler to be registered.');
	}

	transportMock.position = '100:0:0';
	handler();
}

beforeEach(() => {
	vi.clearAllMocks();
	samplerMocks.length = 0;
	scheduledRepeats.length = 0;

	for (const event of Object.keys(transportHandlers)) {
		delete transportHandlers[event];
	}

	transportMock.position = '100:0:0';
	transportMock.loop = false;
	transportMock.loopStart = '0:0:0';
	transportMock.loopEnd = '0:0:0';
	transportMock.timeSignature = 4;
	transportBpmMock.value = 120;
});

it('WHEN the service is created it is stopped at beat one without unlocking Tone or starting the transport', () => {
	const { metronomeService } = makeMetronomeService();

	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.currentBeat()).toBe(1);
	expect(contextResumeMock).not.toHaveBeenCalled();
	expect(transportStartMock).not.toHaveBeenCalled();
});

it('WHEN playback starts it unlocks Tone, applies the default BPM through the tempo effect, and starts the transport', async () => {
	const { metronomeService } = makeMetronomeService();

	await metronomeService.start();

	expect(contextResumeMock).toHaveBeenCalledOnce();
	expect(transportBpmMock.value).toBe(100);
	expect(transportStartMock).toHaveBeenCalledOnce();
	expect(metronomeService.isPlaying()).toBe(true);
});

it('WHEN playback starts with a custom tempo it has already applied that BPM to the transport', async () => {
	const { metronomeService } = makeMetronomeService({ bpm: 132 });

	expect(transportBpmMock.value).toBe(132);

	await metronomeService.start();

	expect(transportBpmMock.value).toBe(132);
	expect(metronomeService.isPlaying()).toBe(true);
});

it('WHEN playback is stopped during Tone startup it does not start the transport or play samples', async () => {
	let resolveToneStartup: (() => void) | undefined;
	const toneStartup = new Promise<void>(resolve => {
		resolveToneStartup = resolve;
	});
	contextResumeMock.mockImplementationOnce(() => toneStartup);

	const { metronomeService } = makeMetronomeService();

	const startPromise = metronomeService.start();
	await vi.waitFor(() => {
		expect(contextResumeMock).toHaveBeenCalledOnce();
	});
	metronomeService.stop();

	if (resolveToneStartup === undefined) {
		throw new Error('Expected Tone startup to be pending.');
	}
	resolveToneStartup();
	await startPromise;

	expect(transportStartMock).not.toHaveBeenCalled();
	expect(samplerMocks).toHaveLength(0);
	expect(metronomeService.isPlaying()).toBe(false);
});

it('WHEN beats are driven through the 4n tick it walks beats 1 to 8 of an 8/8 signature with the right samples', async () => {
	const { metronomeService, samplerService } = makeMetronomeService({ signatureNum: 8 });

	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = samplerMocks[0];
	const measureStartSampler = samplerMocks[1];

	if (ordinarySampler === undefined || measureStartSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	await metronomeService.start();

	const positions = [
		'100:0:0',
		'100:0:2',
		'101:0:0',
		'101:0:2',
		'102:0:0',
		'102:0:2',
		'103:0:0',
		'103:0:2',
	];
	const expectedBeats = [1, 2, 3, 4, 5, 6, 7, 8];

	positions.forEach((position, index) => {
		const expectedBeat = expectedBeats[index] as number;

		tickAt(position, 1 + index * 0.25);
		expect(metronomeService.currentBeat()).toBe(expectedBeat);
	});

	expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1 },
	]);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
		{ note: 'C4', duration: '8n', scheduledTime: 1.5 },
		{ note: 'C4', duration: '8n', scheduledTime: 1.75 },
		{ note: 'C4', duration: '8n', scheduledTime: 2 },
		{ note: 'C4', duration: '8n', scheduledTime: 2.25 },
		{ note: 'C4', duration: '8n', scheduledTime: 2.5 },
		{ note: 'C4', duration: '8n', scheduledTime: 2.75 },
	]);
});

it('WHEN the loop wraps it plays the measure-start sample again and resets to beat one', async () => {
	const { metronomeService, samplerService } = makeMetronomeService({ signatureNum: 8 });

	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = samplerMocks[0];
	const measureStartSampler = samplerMocks[1];

	if (ordinarySampler === undefined || measureStartSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	await metronomeService.start();
	tickAt('100:0:0', 1);
	tickAt('100:0:2', 1.25);
	expect(metronomeService.currentBeat()).toBe(2);

	fireLoopStart();
	tickAt('100:0:0', 2);

	expect(metronomeService.currentBeat()).toBe(1);
	expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1 },
		{ note: 'C4', duration: '8n', scheduledTime: 2 },
	]);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
	]);
});

it('WHEN playback stops it unschedules, pauses and rewinds the transport, and resets to beat one', async () => {
	const { metronomeService, samplerService } = makeMetronomeService({ signatureNum: 8 });

	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = samplerMocks[0];
	const measureStartSampler = samplerMocks[1];

	if (ordinarySampler === undefined || measureStartSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	await metronomeService.start();
	tickAt('100:0:0', 1);
	tickAt('100:0:2', 1.25);

	metronomeService.stop();

	expect(transportPauseMock).toHaveBeenCalled();
	expect(transportMock.position).toBe('100:0:0');
	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.currentBeat()).toBe(1);

	tickAt('101:0:0', 1.5);

	expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1 },
	]);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
	]);
});
