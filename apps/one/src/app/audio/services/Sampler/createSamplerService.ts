import { createSignal } from 'solid-js';
import { Sampler } from 'tone';

import type { SamplerInstance, SamplerOptions, SamplerService } from './types';

type SamplerServiceDependencies = {
	Sampler?: typeof Sampler;
};

export function createSamplerService({
	Sampler: SamplerImpl = Sampler,
}: SamplerServiceDependencies = {}): SamplerService {
	function createSampler({ map }: SamplerOptions): SamplerInstance {
		const [isReady, setReady] = createSignal(false);
		const options = { onload: () => setReady(true) };
		const sampler = new SamplerImpl(map, options).toDestination();

		return { isReady, sampler };
	}

	return {
		createSampler,
	};
}
