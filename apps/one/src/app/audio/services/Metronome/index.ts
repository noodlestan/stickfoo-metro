import { samplerService } from '../Sampler';
import { signatureService } from '../Signature';
import { toneService } from '../Tone';
import { createTransportService } from '../Transport';
import { createMetronomeService } from './createMetronomeService';

export { createMetronomeService } from './createMetronomeService';
export type { MetronomeService, MetronomeServiceDependencies } from './types';

export const metronomeService = createMetronomeService({
	toneService,
	signatureService,
	samplerService,
	transportService: createTransportService(),
});
