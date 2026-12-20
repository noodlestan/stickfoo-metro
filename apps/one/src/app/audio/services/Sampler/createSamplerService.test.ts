import { beforeEach, expect, it, vi } from 'vitest';

import { toneSamplerMockInstances } from '../../../../test/helpers/sampler';

import {
	MEASURE_START_SAMPLE_SLOT,
	ORDINARY_SAMPLE_SLOT,
	type SampleSlot,
	createSamplerService,
} from './index';

vi.mock('tone', async () => {
	const { ToneSamplerDouble } = await import('../../../../test/helpers/sampler');

	return { Sampler: ToneSamplerDouble };
});

beforeEach(() => {
	toneSamplerMockInstances.length = 0;
});

it('WHEN separate services load samples they retain independent slots', () => {
	const firstSamplerService = createSamplerService();
	const secondSamplerService = createSamplerService();

	firstSamplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'first.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	if (ordinarySampler === undefined) {
		throw new Error('Expected the ordinary sampler mock to be created.');
	}
	ordinarySampler.options.onload();

	expect(firstSamplerService.isSampleReady(ORDINARY_SAMPLE_SLOT)).toBe(true);
	expect(secondSamplerService.isSampleReady(ORDINARY_SAMPLE_SLOT)).toBe(false);
});

it('WHEN both slots are loaded it reports readiness and keeps their sources', () => {
	const samplerService = createSamplerService();

	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	const measureStartSampler = toneSamplerMockInstances[1];
	if (ordinarySampler === undefined || measureStartSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	expect(samplerService.isSampleReady(ORDINARY_SAMPLE_SLOT)).toBe(true);
	expect(samplerService.isSampleReady(MEASURE_START_SAMPLE_SLOT)).toBe(true);
	expect(ordinarySampler.sampleMap).toEqual({ C4: 'ordinary.wav' });
	expect(measureStartSampler.sampleMap).toEqual({ C4: 'measure-start.wav' });
});

it.each<SampleSlot>([ORDINARY_SAMPLE_SLOT, MEASURE_START_SAMPLE_SLOT])(
	'WHEN the %s slot is replaced it resets readiness and disposes the prior sampler',
	slot => {
		const samplerService = createSamplerService();
		samplerService.loadSample(slot, 'old.wav');

		const previousSampler = toneSamplerMockInstances[0];
		if (previousSampler === undefined) {
			throw new Error('Expected the initial sampler mock to be created.');
		}
		previousSampler.options.onload();

		samplerService.loadSample(slot, 'new.wav');

		expect(previousSampler.disposed).toBe(true);
		expect(samplerService.isSampleReady(slot)).toBe(false);

		previousSampler.options.onload();

		expect(samplerService.isSampleReady(slot)).toBe(false);

		const replacementSampler = toneSamplerMockInstances[1];
		if (replacementSampler === undefined) {
			throw new Error('Expected the replacement sampler mock to be created.');
		}
		replacementSampler.options.onload();

		expect(samplerService.isSampleReady(slot)).toBe(true);
	},
);

it('WHEN an ordinary beat is requested it plays the ordinary sample', () => {
	const samplerService = createSamplerService();
	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	if (ordinarySampler === undefined) {
		throw new Error('Expected the ordinary sampler mock to be created.');
	}
	ordinarySampler.options.onload();

	samplerService.playSample(2);

	expect(ordinarySampler.triggerAttackReleaseCalls).toHaveLength(1);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: undefined },
	]);
});

it('WHEN beat one is requested and measure-start is loaded it replaces ordinary playback', () => {
	const samplerService = createSamplerService();
	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	const measureStartSampler = toneSamplerMockInstances[1];
	if (ordinarySampler === undefined || measureStartSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	samplerService.playSample(1);

	expect(ordinarySampler.triggerAttackReleaseCalls).toHaveLength(0);
	expect(measureStartSampler.triggerAttackReleaseCalls).toHaveLength(1);
	expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: undefined },
	]);
});

it('WHEN a scheduled time is supplied it forwards it to the Tone sampler', () => {
	const samplerService = createSamplerService();
	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	if (ordinarySampler === undefined) {
		throw new Error('Expected the ordinary sampler mock to be created.');
	}
	ordinarySampler.options.onload();

	samplerService.playSample(2, 1.25);

	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
	]);
});

it('WHEN beat one is requested before measure-start loads it falls back to ordinary', () => {
	const samplerService = createSamplerService();
	samplerService.loadSample(ORDINARY_SAMPLE_SLOT, 'ordinary.wav');
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const ordinarySampler = toneSamplerMockInstances[0];
	if (ordinarySampler === undefined) {
		throw new Error('Expected the ordinary sampler mock to be created.');
	}
	ordinarySampler.options.onload();

	samplerService.playSample(1);

	expect(ordinarySampler.triggerAttackReleaseCalls).toHaveLength(1);
	expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
		{ note: 'C4', duration: '8n', scheduledTime: undefined },
	]);
});

it('WHEN a requested sample is unavailable it does not play audio', () => {
	const samplerService = createSamplerService();
	samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, 'measure-start.wav');

	const measureStartSampler = toneSamplerMockInstances[0];
	if (measureStartSampler === undefined) {
		throw new Error('Expected the measure-start sampler mock to be created.');
	}
	measureStartSampler.options.onload();

	samplerService.playSample(2);

	expect(measureStartSampler.triggerAttackReleaseCalls).toHaveLength(0);
});
