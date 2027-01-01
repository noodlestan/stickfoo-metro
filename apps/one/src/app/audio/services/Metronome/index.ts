import { createRoot } from 'solid-js';

import { samplerService } from '../Sampler';
import { signatureService } from '../Signature';
import { tempoService } from '../Tempo';
import { toneService } from '../Tone';
import { transportService } from '../Transport';

import { createMetronomeService } from './createMetronomeService';

export { createMetronomeService } from './createMetronomeService';
export type { MetronomeService, MetronomeServiceDependencies } from './types';

export const metronomeService = createRoot(() =>
	createMetronomeService({
		toneService,
		tempoService,
		signatureService,
		samplerService,
		transportService,
	}),
);
