import type { Accessor } from 'solid-js';

import type { ModeService } from '../Mode';
import type { SamplerService } from '../Sampler';
import type { SignatureService } from '../Signature';
import type { ToneService } from '../Tone';
import type { TransportService } from '../Transport';

export type MetronomeServiceDependencies = {
	toneService: ToneService;
	signatureService: SignatureService;
	samplerService: SamplerService;
	transportService: TransportService;
	modeService: ModeService;
};

export type MetronomeService = {
	isPlaying: Accessor<boolean>;
	isReady: Accessor<boolean>;
	currentBeat: Accessor<number>;
	start: () => Promise<void>;
	stop: () => void;
};
