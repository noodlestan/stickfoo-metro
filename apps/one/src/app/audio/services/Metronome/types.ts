import type { Accessor } from 'solid-js';

import type { SamplerService } from '../Sampler';
import type { SignatureService } from '../Signature';
import type { TempoService } from '../Tempo';
import type { ToneService } from '../Tone';
import type { TransportService } from '../Transport';

export type MetronomeServiceDependencies = {
	toneService: ToneService;
	tempoService: TempoService;
	signatureService: SignatureService;
	samplerService: SamplerService;
	transportService: TransportService;
};

export type MetronomeService = {
	isPlaying: Accessor<boolean>;
	isReady: Accessor<boolean>;
	currentBeat: Accessor<number>;
	start: () => Promise<void>;
	stop: () => void;
};
