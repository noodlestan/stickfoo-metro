import type { Sampler } from 'tone';
import { beforeEach, expect, it, vi } from 'vitest';

import { ToneSamplerDouble } from '../../../../test/helpers/sampler/ToneSamplerDouble';
import { createRecordingSamplerDoubleClass } from '../../../../test/helpers/sampler/createRecordingSamplerDoubleClass';
import { makeDefaultTimelineFixture } from '../../../../test/helpers/timeline/makeTimelineFixture';
import { tickAt } from '../../../../test/helpers/transport/getRepeatCallback';
import { resetTransportMock } from '../../../../test/helpers/transport/resetTransportMock';
import { transportMock } from '../../../../test/helpers/transport/transportMock';
import { createModeService } from '../Mode';
import { createSamplerService } from '../Sampler';
import { createSignatureService } from '../Signature';
import { createTempoService } from '../Tempo';
import type { TimelineService } from '../Timeline/types';
import { createTransportService } from '../Transport';

import { PATTERN_LANES, createPatternService } from './index';

const samplerMocks: ToneSamplerDouble[] = [];
const RecordingSamplerDouble = createRecordingSamplerDoubleClass(samplerMocks);

function createSamplerServiceDouble() {
	return createSamplerService({ Sampler: RecordingSamplerDouble as unknown as typeof Sampler });
}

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

function makePatternService(options: { bpm?: number } = {}) {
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
	const patternService = createPatternService({
		signatureService,
		tempoService,
		samplerService,
		transportService,
		modeService,
	});

	return {
		patternService,
		modeService,
		signatureService,
		tempoService,
		transportService,
	};
}

function getPatternSampler(): ToneSamplerDouble {
	const sampler = samplerMocks[0];

	if (sampler === undefined) {
		throw new Error('Expected the pattern sampler mock to be created.');
	}

	return sampler;
}

async function flushEffects(): Promise<void> {
	await new Promise<void>(resolve => setTimeout(resolve, 0));
}

beforeEach(() => {
	vi.clearAllMocks();
	samplerMocks.length = 0;
	resetTransportMock({ resetBpm: true });
});

it('WHEN the service is created it exposes the fixed lanes, 16 steps at 4/4, and no cell on', () => {
	const { patternService } = makePatternService();

	expect(PATTERN_LANES.map(lane => lane.id)).toEqual(['click', 'wood']);
	expect(patternService.stepsPerMeasure()).toBe(16);
	expect(patternService.isCellOn('click', 0)).toBe(false);
	expect(patternService.isCellOn('wood', 15)).toBe(false);
	expect(getPatternSampler().sampleMap).toEqual({
		C1: '/audio/metronome/click.wav',
		C2: '/audio/metronome/wood.mp3',
	});
});

it('WHEN a cell is toggled it flips on and off and ignores out-of-range steps', () => {
	const { patternService } = makePatternService();

	patternService.toggleCell('click', 0);
	expect(patternService.isCellOn('click', 0)).toBe(true);

	patternService.toggleCell('click', 0);
	expect(patternService.isCellOn('click', 0)).toBe(false);

	patternService.toggleCell('click', 48);
	expect(patternService.isCellOn('click', 48)).toBe(false);
});

it('WHEN the sounding signature changes it re-derives steps per measure as four per beat', () => {
	const { patternService, signatureService } = makePatternService();

	expect(patternService.stepsPerMeasure()).toBe(16);

	signatureService.setSignature({ num: 3, div: 4 });
	expect(patternService.stepsPerMeasure()).toBe(12);

	signatureService.setSignature({ num: 12, div: 8 });
	expect(patternService.stepsPerMeasure()).toBe(48);
});

it('WHEN Pattern mode plays THEN on-cells sound together at their step times with velocity 1 and div duration', async () => {
	const { patternService, modeService, tempoService, transportService } = makePatternService();
	const sampler = getPatternSampler();

	tempoService.setBpm(60);
	patternService.toggleCell('click', 0);
	patternService.toggleCell('wood', 0);
	patternService.toggleCell('wood', 3);
	patternService.toggleCell('click', 5);

	modeService.setMode('pattern');
	transportService.start();
	await flushEffects();

	tickAt('100:0:0', 10);
	tickAt('101:0:0', 11);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 10, velocity: 1 },
		{ note: 'C2', duration: '4n', scheduledTime: 10, velocity: 1 },
		{ note: 'C2', duration: '4n', scheduledTime: 10.75, velocity: 1 },
		{ note: 'C1', duration: '4n', scheduledTime: 11.25, velocity: 1 },
	]);
});

it('WHEN mode is Metro THEN Pattern steps do not sound', async () => {
	const { patternService, transportService } = makePatternService();
	const sampler = getPatternSampler();

	patternService.toggleCell('click', 0);
	transportService.start();
	await flushEffects();

	tickAt('100:0:0', 10);

	expect(sampler.triggerAttackReleaseCalls).toEqual([]);
});

it('WHEN mode switches to Pattern while playing THEN playback sounds from the next beat without restarting transport', async () => {
	const { patternService, modeService, tempoService, transportService } = makePatternService();
	const sampler = getPatternSampler();

	tempoService.setBpm(60);
	patternService.toggleCell('click', 4);
	transportService.start();
	await flushEffects();
	tickAt('100:0:0', 10);

	expect(sampler.triggerAttackReleaseCalls).toEqual([]);

	transportMock.position = '100:0:2';
	modeService.setMode('pattern');
	await flushEffects();
	tickAt('101:0:0', 11);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 11, velocity: 1 },
	]);
});

it('WHEN a cell is toggled while playing THEN the next step firing uses the new state', async () => {
	const { patternService, modeService, tempoService, transportService } = makePatternService();
	const sampler = getPatternSampler();

	tempoService.setBpm(60);
	modeService.setMode('pattern');
	transportService.start();
	await flushEffects();
	tickAt('100:0:0', 10);

	expect(sampler.triggerAttackReleaseCalls).toEqual([]);

	patternService.toggleCell('click', 4);
	tickAt('101:0:0', 11);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 11, velocity: 1 },
	]);
});

it('WHEN the sounding signature is div 8 THEN step spacing follows the beat unit and duration', async () => {
	const { patternService, signatureService, modeService, tempoService, transportService } =
		makePatternService();
	const sampler = getPatternSampler();

	tempoService.setBpm(60);
	signatureService.setSignature({ num: 4, div: 8 });
	patternService.toggleCell('wood', 1);
	modeService.setMode('pattern');
	transportService.start();
	await flushEffects();

	tickAt('100:0:0', 20);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C2', duration: '8n', scheduledTime: 20.125, velocity: 1 },
	]);
});

it('WHEN the signature shrinks cells outside the range stay stored but silent and return when it grows', async () => {
	const { patternService, signatureService, modeService, tempoService, transportService } =
		makePatternService();
	const sampler = getPatternSampler();

	tempoService.setBpm(60);
	patternService.toggleCell('click', 12);
	modeService.setMode('pattern');
	signatureService.setSignature({ num: 3, div: 4 });

	expect(patternService.stepsPerMeasure()).toBe(12);
	expect(patternService.isCellOn('click', 12)).toBe(true);

	transportService.start();
	await flushEffects();

	tickAt('102:0:0', 10);
	expect(sampler.triggerAttackReleaseCalls).toEqual([]);

	signatureService.setSignature({ num: 4, div: 4 });
	tickAt('103:0:0', 11);

	expect(sampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C1', duration: '4n', scheduledTime: 11, velocity: 1 },
	]);
});
