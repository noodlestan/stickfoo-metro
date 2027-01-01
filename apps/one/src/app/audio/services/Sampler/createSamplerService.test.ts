import type { Sampler } from 'tone';
import { beforeEach, expect, it, vi } from 'vitest';

import { ToneSamplerDouble } from '../../../../test/helpers/sampler/ToneSamplerDouble';

import { createSamplerService } from './index';

const samplerMocks: RecordingSamplerDouble[] = [];

class RecordingSamplerDouble extends ToneSamplerDouble {
	destinationCallCount = 0;

	constructor(sampleMap: Record<string, string | AudioBuffer>, options: { onload: () => void }) {
		super(sampleMap, options);
		samplerMocks.push(this);
	}

	override toDestination(): this {
		this.destinationCallCount += 1;

		return super.toDestination();
	}
}

function createSamplerServiceDouble() {
	return createSamplerService({ Sampler: RecordingSamplerDouble as unknown as typeof Sampler });
}

vi.mock('tone', async () => {
	const { ToneSamplerDouble } = await import('../../../../test/helpers/sampler/ToneSamplerDouble');

	return { Sampler: ToneSamplerDouble };
});

beforeEach(() => {
	samplerMocks.length = 0;
});

it('WHEN createSampler is called it constructs the injected Sampler with the supplied map and onload', () => {
	const samplerService = createSamplerServiceDouble();
	const map = { C1: 'click.wav', C2: 'wood.mp3' };

	const instance = samplerService.createSampler({ map });

	const samplerDouble = samplerMocks[0];

	if (samplerDouble === undefined) {
		throw new Error('Expected the sampler mock to be created.');
	}

	expect(samplerDouble.sampleMap).toEqual({ C1: 'click.wav', C2: 'wood.mp3' });
	expect(typeof samplerDouble.options.onload).toBe('function');
	expect(samplerDouble.destinationCallCount).toBe(1);
	expect(instance.sampler).toBe(samplerDouble);
});

it('WHEN onload has not fired isReady is false and after onload it is true', () => {
	const samplerService = createSamplerServiceDouble();

	const instance = samplerService.createSampler({ map: { C1: 'click.wav' } });

	const samplerDouble = samplerMocks[0];

	if (samplerDouble === undefined) {
		throw new Error('Expected the sampler mock to be created.');
	}

	expect(instance.isReady()).toBe(false);

	samplerDouble.options.onload();

	expect(instance.isReady()).toBe(true);
});

it('WHEN two sampler instances are created their readiness is independent', () => {
	const samplerService = createSamplerServiceDouble();
	const firstInstance = samplerService.createSampler({ map: { C1: 'first.wav' } });
	const secondInstance = samplerService.createSampler({ map: { C2: 'second.wav' } });

	const firstSampler = samplerMocks[0];
	const secondSampler = samplerMocks[1];

	if (firstSampler === undefined || secondSampler === undefined) {
		throw new Error('Expected both sampler mocks to be created.');
	}

	firstSampler.options.onload();

	expect(firstInstance.isReady()).toBe(true);
	expect(secondInstance.isReady()).toBe(false);

	secondSampler.options.onload();

	expect(firstInstance.isReady()).toBe(true);
	expect(secondInstance.isReady()).toBe(true);
});

it('WHEN separate services create samplers their readiness is independent', () => {
	const firstSamplerService = createSamplerServiceDouble();
	const secondSamplerService = createSamplerServiceDouble();
	const firstInstance = firstSamplerService.createSampler({ map: { C1: 'first.wav' } });
	const secondInstance = secondSamplerService.createSampler({ map: { C1: 'second.wav' } });

	const firstSampler = samplerMocks[0];

	if (firstSampler === undefined) {
		throw new Error('Expected the first sampler mock to be created.');
	}

	firstSampler.options.onload();

	expect(firstInstance.isReady()).toBe(true);
	expect(secondInstance.isReady()).toBe(false);
});
