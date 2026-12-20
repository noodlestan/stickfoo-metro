import { MEASURE_START_SAMPLE_SLOT, ORDINARY_SAMPLE_SLOT, samplerService } from '../Sampler';
import { signatureService } from '../Signature';
import { tempoService } from '../Tempo';
import { toneService } from '../Tone';
import { createTransportService } from '../Transport';

import { createMetronomeService } from './createMetronomeService';

export { createMetronomeService } from './createMetronomeService';
export type { MetronomeService, MetronomeServiceDependencies } from './types';

export const metronomeService = createMetronomeService({
	toneService,
	tempoService,
	signatureService,
	samplerService,
	transportService: createTransportService(),
});

samplerService.loadSample(ORDINARY_SAMPLE_SLOT, '/audio/metronome/wood.mp3');
samplerService.loadSample(MEASURE_START_SAMPLE_SLOT, '/audio/metronome/click.wav');
