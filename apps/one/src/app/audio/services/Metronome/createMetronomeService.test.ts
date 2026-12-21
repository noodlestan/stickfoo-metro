import type { Sampler } from 'tone';
import { beforeEach, expect, it, vi } from 'vitest';

import { ToneSamplerDouble } from '../../../../test/helpers/sampler/ToneSamplerDouble';
import { contextResumeMock } from '../../../../test/helpers/tone/contextResumeMock';
import { scheduledBeats } from '../../../../test/helpers/transport/scheduledBeats';
import { transportBpmMock } from '../../../../test/helpers/transport/transportBpmMock';
import { transportMock } from '../../../../test/helpers/transport/transportMock';
import { MEASURE_START_SAMPLE_SLOT, ORDINARY_SAMPLE_SLOT, createSamplerService } from '../Sampler';
import { createSignatureService } from '../Signature';
import { createTempoService } from '../Tempo';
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

const transportClearMock = vi.mocked(transportMock.clear);
const transportScheduleRepeatMock = vi.mocked(transportMock.scheduleRepeat);
const transportStartMock = vi.mocked(transportMock.start);
const transportStopMock = vi.mocked(transportMock.stop);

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

beforeEach(() => {
	vi.clearAllMocks();
	samplerMocks.length = 0;
	scheduledBeats.length = 0;
	transportBpmMock.value = 120;
});

it('WHEN the service is created it is stopped at beat one', () => {
	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService: createTempoService(),
		signatureService: createSignatureService(),
		samplerService: createSamplerServiceDouble(),
		transportService: createTransportService(),
	});

	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.currentBeat()).toBe(1);
	expect(contextResumeMock).not.toHaveBeenCalled();
	expect(transportStartMock).not.toHaveBeenCalled();
});

it('WHEN playback starts it unlocks Tone and starts the established transport', async () => {
	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService: createTempoService(),
		signatureService: createSignatureService(),
		samplerService: createSamplerServiceDouble(),
		transportService: createTransportService(),
	});

	await metronomeService.start();

	expect(contextResumeMock).toHaveBeenCalledOnce();
	expect(transportBpmMock.value).toBe(100);
	expect(scheduledBeats).toHaveLength(1);
	expect(transportStartMock).toHaveBeenCalledOnce();
	expect(metronomeService.isPlaying()).toBe(true);
});

it('WHEN playback starts with a custom tempo it applies that BPM to the transport', async () => {
	const tempoService = createTempoService();
	tempoService.setBpm(132);

	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService,
		signatureService: createSignatureService(),
		samplerService: createSamplerServiceDouble(),
		transportService: createTransportService(),
	});

	await metronomeService.start();

	expect(transportBpmMock.value).toBe(132);
});

it('WHEN playback is stopped during Tone startup it does not schedule or start the transport', async () => {
	let resolveToneStartup: (() => void) | undefined;
	const toneStartup = new Promise<void>(resolve => {
		resolveToneStartup = resolve;
	});
	contextResumeMock.mockImplementationOnce(() => toneStartup);

	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService: createTempoService(),
		signatureService: createSignatureService(),
		samplerService: createSamplerServiceDouble(),
		transportService: createTransportService(),
	});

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

	expect(transportScheduleRepeatMock).not.toHaveBeenCalled();
	expect(transportStartMock).not.toHaveBeenCalled();
	expect(metronomeService.isPlaying()).toBe(false);
});

it('WHEN scheduled beats arrive it selects samples, forwards audio time, and updates the beat', async () => {
	const samplerService = createSamplerServiceDouble();
	const signatureService = createSignatureService();
	signatureService.setNum(2);
	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService: createTempoService(),
		signatureService,
		samplerService,
		transportService: createTransportService(),
	});
	await metronomeService.start();

	const ordinarySampler = samplerMocks[0];
	const measureStartSampler = samplerMocks[1];
	const scheduledBeat = scheduledBeats[0];
	if (
		ordinarySampler === undefined ||
		measureStartSampler === undefined ||
		scheduledBeat === undefined
	) {
		throw new Error('Expected both sampler mocks and the scheduled beat to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	scheduledBeat.callback(1.25);
	expect(metronomeService.currentBeat()).toBe(1);

	scheduledBeat.callback(1.5);
	expect(metronomeService.currentBeat()).toBe(2);

	scheduledBeat.callback(1.75);
	expect(metronomeService.currentBeat()).toBe(1);

	expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
		{ note: 'C4', duration: '8n', scheduledTime: 1.75 },
	]);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.5 },
	]);
	expect(metronomeService.currentBeat()).toBe(1);
});

it('WHEN playback stops it unschedules, stops the transport, and resets to beat one', async () => {
	const signatureService = createSignatureService();
	const metronomeService = createMetronomeService({
		toneService: createToneService(),
		tempoService: createTempoService(),
		signatureService,
		samplerService: createSamplerServiceDouble(),
		transportService: createTransportService(),
	});
	await metronomeService.start();

	const scheduledBeat = scheduledBeats[0];
	if (scheduledBeat === undefined) {
		throw new Error('Expected the transport beat to be scheduled.');
	}
	scheduledBeat.callback(1.25);
	scheduledBeat.callback(1.5);

	metronomeService.stop();

	expect(transportClearMock).toHaveBeenCalledOnce();
	expect(transportClearMock).toHaveBeenCalledWith(1);
	expect(transportStopMock).toHaveBeenCalledOnce();
	expect(metronomeService.isPlaying()).toBe(false);
	expect(metronomeService.currentBeat()).toBe(1);
});
