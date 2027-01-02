import type { Sampler } from 'tone';
import { beforeEach, expect, it, vi } from 'vitest';

import { ToneSamplerDouble } from '../../../../test/helpers/sampler/ToneSamplerDouble';
import { createRecordingSamplerDoubleClass } from '../../../../test/helpers/sampler/createRecordingSamplerDoubleClass';
import { makeDefaultTimelineFixture } from '../../../../test/helpers/timeline/makeTimelineFixture';
import { contextResumeMock } from '../../../../test/helpers/tone/contextResumeMock';
import {
	getLoopStartHandler,
	getRepeatCallback,
	tickAt,
} from '../../../../test/helpers/transport/getRepeatCallback';
import { resetTransportMock } from '../../../../test/helpers/transport/resetTransportMock';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import { transportMock } from '../../../../test/helpers/transport/transportMock';
import { createModeService } from '../Mode';
import { createSamplerService } from '../Sampler';
import { createSignatureService } from '../Signature';
import { createTempoService } from '../Tempo';
import type { TimelineService } from '../Timeline/types';
import { createToneService } from '../Tone';
import { createTransportService } from '../Transport';

import { createMetronomeService } from './index';

const samplerMocks: ToneSamplerDouble[] = [];

const RecordingSamplerDouble = createRecordingSamplerDoubleClass(samplerMocks);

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
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

function createTimelineServiceDouble(): TimelineService {
	const timeline = makeDefaultTimelineFixture();

	return { createTimelineTrack: () => timeline };
}

function makeMetronomeService(options: { bpm?: number } = {}) {
	const tempoService = createTempoService();

	if (options.bpm !== undefined) {
		tempoService.setBpm(options.bpm);
	}

	const signatureService = createSignatureService();
	const modeService = createModeService();
	const samplerService = createSamplerServiceDouble();
	const transportService = createTransportService({
		timelineService: createTimelineServiceDouble(),
		tempoService,
	});
	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		signatureService,
		samplerService,
		transportService,
		modeService,
	});

	return {
		metronomeService,
		modeService,
		samplerService,
		signatureService,
		tempoService,
		transportService,
	};
}

function getMetronomeSampler(): ToneSamplerDouble {
	const sampler = samplerMocks[0];

	if (sampler === undefined) {
		throw new Error('Expected the metronome sampler mock to be created.');
	}

	return sampler;
}

function fireLoopStart(): void {
	transportMock.position = '100:0:0';
	getLoopStartHandler()(1, 60);
}

beforeEach(() => {
	vi.clearAllMocks();
	samplerMocks.length = 0;
	resetTransportMock({ resetBpm: true });
});

it('WHEN the service is created it is stopped at beat one without unlocking Tone or starting the transport', () => {
	const { metronomeService } = makeMetronomeService();

	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.isReady()).toBe(false);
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
	const sampler = getMetronomeSampler();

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
	expect(sampler.triggerAttackReleaseCalls).toEqual([]);
	expect(metronomeService.isPlaying()).toBe(false);
});

it('WHEN ticking across positions it triggers C1 only on beat 0 and C2 otherwise with accent velocities', async () => {
	const { metronomeService } = makeMetronomeService();
	const sampler = getMetronomeSampler();

	expect(sampler.sampleMap).toEqual({
		C1: '/audio/metronome/click.wav',
		C2: '/audio/metronome/wood.mp3',
	});

	await metronomeService.start();

	tickAt('100:0:0', 1);
	tickAt('101:0:0', 1.5);
	tickAt('102:0:0', 2);
	tickAt('103:0:0', 2.5);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 1, velocity: 1 },
		{ note: 'C2', duration: '4n', scheduledTime: 1.5, velocity: 0.5 },
		{ note: 'C2', duration: '4n', scheduledTime: 2, velocity: 1 },
		{ note: 'C2', duration: '4n', scheduledTime: 2.5, velocity: 0.5 },
	]);
});

it('WHEN the loop wraps it triggers C1 again on beat 0', async () => {
	const { metronomeService } = makeMetronomeService();
	const sampler = getMetronomeSampler();

	await metronomeService.start();
	tickAt('100:0:0', 1);
	tickAt('101:0:0', 1.5);

	fireLoopStart();
	tickAt('100:0:0', 2);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 1, velocity: 1 },
		{ note: 'C2', duration: '4n', scheduledTime: 1.5, velocity: 0.5 },
		{ note: 'C1', duration: '4n', scheduledTime: 2, velocity: 1 },
	]);
});

it('WHEN div changes while playing it plays a single note per beat step on the next beat', async () => {
	const { metronomeService, signatureService } = makeMetronomeService();
	const sampler = getMetronomeSampler();

	await metronomeService.start();

	signatureService.setSignature({ num: 4, div: 8 });

	tickAt('101:0:0', 1.5);

	// The tick catches up the downbeat step scheduled at the previous quarter
	// boundary, then plays the current beat step — one note per step.
	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '8n', scheduledTime: 0.9, velocity: 1 },
		{ note: 'C2', duration: '8n', scheduledTime: 1.5, velocity: 0.5 },
	]);
});

it('WHEN the transport pauses itself at the end measure THEN the metronome playing state follows the transport', async () => {
	const { metronomeService, transportService } = makeMetronomeService();

	await metronomeService.start();

	expect(metronomeService.isPlaying).toBe(transportService.isPlaying);
	expect(metronomeService.isPlaying()).toBe(true);

	tickAt('105:0:0', 2);

	expect(transportPauseMock).toHaveBeenCalled();
	expect(transportService.isPlaying()).toBe(false);
	expect(metronomeService.isPlaying()).toBe(false);
});

it('WHEN playback stops it unschedules so further ticks record no sampler calls', async () => {
	const { metronomeService } = makeMetronomeService();
	const sampler = getMetronomeSampler();

	await metronomeService.start();
	tickAt('100:0:0', 1);

	metronomeService.stop();

	expect(transportPauseMock).toHaveBeenCalled();
	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.currentBeat()).toBe(1);

	tickAt('101:0:0', 1.5);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 1, velocity: 1 },
	]);
});

it('WHEN transport time is beyond the sounding numerator THEN currentBeat returns the numerator', () => {
	const { metronomeService, signatureService } = makeMetronomeService();

	signatureService.setSignature({ num: 2, div: 4 });

	transportMock.position = '103:0:0';
	getRepeatCallback('32n')(0);

	expect(metronomeService.currentBeat()).toBe(2);
});

it('WHEN mode is Pattern THEN metronome beats do not trigger samples and switching back resumes', async () => {
	const { metronomeService, modeService } = makeMetronomeService();
	const sampler = getMetronomeSampler();

	await metronomeService.start();
	modeService.setMode('pattern');
	await new Promise<void>(resolve => setTimeout(resolve, 0));

	tickAt('101:0:0', 1.5);

	expect(sampler.triggerAttackReleaseCalls).toEqual([]);

	transportMock.position = '101:0:2';
	modeService.setMode('metro');
	await new Promise<void>(resolve => setTimeout(resolve, 0));
	tickAt('102:0:0', 2);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C2', duration: '4n', scheduledTime: 2, velocity: 1 },
	]);
});
