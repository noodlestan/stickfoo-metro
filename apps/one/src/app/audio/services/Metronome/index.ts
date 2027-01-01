import { createRoot } from 'solid-js';

import { samplerService } from '../Sampler';
import { signatureService } from '../Signature';
import { toneService } from '../Tone';
import { transportService } from '../Transport';

import { createMetronomeService } from './createMetronomeService';

export { createMetronomeService } from './createMetronomeService';
export type { MetronomeService, MetronomeServiceDependencies } from './types';

export const metronomeService = createRoot(() =>
	createMetronomeService({
		toneService,
		signatureService,
		samplerService,
		transportService,
	}),
);
