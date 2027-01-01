import type { Accessor } from 'solid-js';
import type { Sampler, ToneAudioBuffer } from 'tone';

export type SamplesMap = {
	[note: string]: string | AudioBuffer | ToneAudioBuffer;
};

export type SamplerOptions = { map: SamplesMap };

export type SamplerInstance = {
	isReady: Accessor<boolean>;
	sampler: Sampler;
};

export type SamplerService = {
	createSampler: (options: SamplerOptions) => SamplerInstance;
};
